"use client";

import { useEffect, useRef, useState } from "react";
import {
  BellRing,
  Check,
  ChevronDown,
  Radio,
  UtensilsCrossed,
  Volume2,
  VolumeX,
} from "lucide-react";
import { markOrderServed } from "@/app/waiter/actions";
import { formatPKR, parseOrderAddons } from "@/lib/plate-builder";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import type {
  WaiterActiveStatus,
  WaiterData,
  WaiterOrder,
} from "@/lib/waiter-types";

type RealtimeStatus = "connecting" | "connected" | "disconnected" | "unconfigured";

const activeStatuses: WaiterActiveStatus[] = [
  "NEW",
  "PREPARING",
  "READY",
  "SERVED",
];

function isWaiterOrder(value: unknown): value is WaiterOrder {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "id" in value &&
    typeof value.id === "string" &&
    "tableNumber" in value &&
    typeof value.tableNumber === "number" &&
    "customerName" in value &&
    (typeof value.customerName === "string" || value.customerName === null) &&
    "createdAt" in value &&
    typeof value.createdAt === "string" &&
    "readyAt" in value &&
    (typeof value.readyAt === "string" || value.readyAt === null) &&
    "total" in value &&
    typeof value.total === "number" &&
    "status" in value &&
    typeof value.status === "string" &&
    activeStatuses.some((status) => status === value.status) &&
    "items" in value &&
    Array.isArray(value.items)
  );
}

function isWaiterData(value: unknown): value is WaiterData {
  if (
    typeof value !== "object" ||
    value === null ||
    !("readyOrders" in value) ||
    !Array.isArray(value.readyOrders) ||
    !value.readyOrders.every(isWaiterOrder) ||
    !("tables" in value) ||
    !Array.isArray(value.tables)
  ) {
    return false;
  }
  return true;
}

function formatTimeSince(timestamp: string) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(timestamp).getTime()) / 60_000),
  );

  if (minutes === 0) {
    return "Just now";
  }
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

function statusBadge(status: WaiterActiveStatus) {
  return {
    NEW: { label: "New", cls: "bg-status-new-bg text-status-new" },
    PREPARING: { label: "Preparing", cls: "bg-status-prep-bg text-status-prep" },
    READY: { label: "Ready", cls: "bg-status-ready-bg text-status-ready" },
    SERVED: { label: "Served", cls: "bg-cream-soft text-charcoal" },
  }[status];
}

function playOrderBeep(audioContext: AudioContext | null) {
  if (!audioContext || audioContext.state !== "running") {
    return;
  }

  const beepDuration = 0.25;
  const gapDuration = 0.1;

  for (let index = 0; index < 3; index += 1) {
    const startTime =
      audioContext.currentTime + index * (beepDuration + gapDuration);
    const endTime = startTime + beepDuration;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, startTime);
    gain.gain.setValueAtTime(1.0, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, endTime);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(endTime);
  }
}

export function WaiterBoard({ initialData }: { initialData: WaiterData }) {
  const [data, setData] = useState(initialData);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeStatus>("connecting");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundError, setSoundError] = useState<string | null>(null);
  const [pendingOrderIds, setPendingOrderIds] = useState<string[]>([]);
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});
  const [expandedTableIds, setExpandedTableIds] = useState<string[]>([]);
  const dataRef = useRef(initialData);
  const soundEnabledRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    let active = true;

    async function refreshOrders() {
      try {
        const response = await fetch("/api/waiter/orders", {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Waiter refresh failed with HTTP ${response.status}.`);
        }

        const result: unknown = await response.json();
        if (!isWaiterData(result)) {
          throw new Error("The server returned invalid waiter data.");
        }
        if (!active) {
          return;
        }

        const previousStatuses = new Map(
          dataRef.current.tables.flatMap((table) =>
            table.activeOrders.map((order) => [order.id, order.status] as const),
          ),
        );
        const newlyReady = result.tables.some((table) =>
          table.activeOrders.some(
            (order) =>
              order.status === "READY" &&
              previousStatuses.get(order.id) !== "READY",
          ),
        );

        dataRef.current = result;
        setData(result);
        setRefreshError(null);

        if (newlyReady && soundEnabledRef.current) {
          playOrderBeep(audioContextRef.current);
        }
      } catch (error) {
        console.error("Could not refresh waiter orders.", error);
        if (active) {
          setRefreshError("Could not refresh orders. Retrying automatically.");
        }
      }
    }

    const pollingTimer = window.setInterval(() => {
      void refreshOrders();
    }, 15_000);

    let removeChannel: (() => void) | null = null;
    async function subscribeToRealtime() {
      try {
        const supabase = await getSupabaseBrowserClient();
        if (!active) {
          return;
        }
        if (!supabase) {
          setRealtimeStatus("unconfigured");
          return;
        }

        const channel = supabase
          .channel("waiter-orders")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "Order" },
            () => {
              void refreshOrders();
            },
          )
          .subscribe((status, error) => {
            if (!active) {
              return;
            }
            if (status === "SUBSCRIBED") {
              setRealtimeStatus("connected");
            } else if (
              status === "CHANNEL_ERROR" ||
              status === "TIMED_OUT" ||
              status === "CLOSED"
            ) {
              setRealtimeStatus("disconnected");
              if (error) {
                console.error("Supabase Realtime subscription failed.", error);
              }
            }
          });
        removeChannel = () => {
          void supabase.removeChannel(channel);
        };
      } catch (error) {
        console.error("Could not initialize Supabase Realtime.", error);
        if (active) {
          setRealtimeStatus("disconnected");
        }
      }
    }

    void subscribeToRealtime();

    return () => {
      active = false;
      window.clearInterval(pollingTimer);
      removeChannel?.();
    };
  }, []);

  async function toggleSound() {
    if (soundEnabled) {
      soundEnabledRef.current = false;
      setSoundEnabled(false);
      return;
    }

    try {
      const audioContext = audioContextRef.current ?? new AudioContext();
      audioContextRef.current = audioContext;
      await audioContext.resume();
      soundEnabledRef.current = true;
      setSoundEnabled(true);
      setSoundError(null);
    } catch (error) {
      console.error("Could not enable waiter order sounds.", error);
      setSoundError("Sound could not be enabled in this browser.");
    }
  }

  async function serveOrder(orderId: string) {
    setPendingOrderIds((current) => [...current, orderId]);
    setActionErrors((current) => {
      const next = { ...current };
      delete next[orderId];
      return next;
    });

    try {
      const result = await markOrderServed(orderId);
      if (!result.success) {
        setActionErrors((current) => ({ ...current, [orderId]: result.error }));
        return;
      }

      const updateOrder = (order: WaiterOrder) =>
        order.id === orderId ? { ...order, status: result.status } : order;
      const updatedData: WaiterData = {
        readyOrders: dataRef.current.readyOrders.filter(
          (order) => order.id !== orderId,
        ),
        tables: dataRef.current.tables.map((table) => ({
          ...table,
          activeOrders: table.activeOrders.map(updateOrder),
        })),
      };
      dataRef.current = updatedData;
      setData(updatedData);
    } catch (error) {
      console.error("Could not mark waiter order as served.", error);
      setActionErrors((current) => ({
        ...current,
        [orderId]: "Could not mark this order as served. Please try again.",
      }));
    } finally {
      setPendingOrderIds((current) =>
        current.filter((pendingId) => pendingId !== orderId),
      );
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl space-y-10 px-4 py-6 sm:px-6 sm:py-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border-warm pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-saffron-deep">
            Floor Service · {data.readyOrders.length} Ready
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-charcoal sm:text-5xl">
            Waiter <em className="italic font-medium text-saffron">Board.</em>
          </h1>
          <p
            className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-ink-muted"
            role="status"
            aria-live="polite"
          >
            <Radio
              className={`h-3.5 w-3.5 ${
                realtimeStatus === "connected"
                  ? "text-status-ready"
                  : "text-saffron"
              }`}
              aria-hidden="true"
            />
            {realtimeStatus === "connected"
              ? "Realtime live"
              : realtimeStatus === "connecting"
                ? "Connecting realtime..."
                : "Polling every 15s"}
          </p>
        </div>

        <button
          type="button"
          aria-pressed={soundEnabled}
          onClick={toggleSound}
          className={`inline-flex min-h-[48px] items-center gap-2 rounded-full px-5 text-xs font-bold uppercase tracking-[0.14em] transition-colors ${
            soundEnabled
              ? "bg-saffron text-charcoal shadow-warm-sm"
              : "border border-border-warm bg-cream-card text-charcoal hover:border-charcoal"
          }`}
        >
          {soundEnabled ? (
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          ) : (
            <VolumeX className="h-4 w-4" aria-hidden="true" />
          )}
          <span>Alerts: {soundEnabled ? "On" : "Off"}</span>
        </button>
      </header>

      {soundError && (
        <p role="alert" className="rounded-2xl bg-status-new-bg px-4 py-3 text-sm text-status-new">
          {soundError}
        </p>
      )}
      {refreshError && (
        <p role="alert" className="rounded-2xl bg-saffron-soft px-4 py-3 text-sm text-charcoal">
          {refreshError}
        </p>
      )}

      {/* Ready To Serve */}
      <section aria-labelledby="ready-heading">
        <div className="mb-4 flex items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron-deep">
            01 / Pickup Pass
          </p>
          <h2 id="ready-heading" className="font-serif text-2xl font-semibold text-charcoal">
            Ready to serve
          </h2>
        </div>

        {data.readyOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border-warm bg-cream-card px-6 py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cream-soft text-ink-muted">
              <BellRing className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 font-serif text-xl font-semibold text-charcoal">
              Nothing waiting on the pass
            </p>
            <p className="mt-1 text-sm text-ink-muted">
              Ready dishes will pop up here with a chime.
            </p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {data.readyOrders.map((order) => {
              const isPending = pendingOrderIds.includes(order.id);
              return (
                <article
                  key={order.id}
                  className="flex flex-col justify-between rounded-3xl border border-border-warm border-l-[6px] border-l-status-ready bg-cream-card p-5 shadow-warm-sm"
                >
                  <div>
                    <header className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-status-ready-bg px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-status-ready">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          Ready
                        </span>
                        <p className="mt-2 text-xs text-ink-muted">
                          #{order.id.slice(-5).toUpperCase()} · Ready{" "}
                          {formatTimeSince(order.readyAt ?? order.createdAt)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                          Table
                        </span>
                        <span className="font-serif text-5xl font-bold leading-none text-charcoal">
                          {order.tableNumber}
                        </span>
                      </div>
                    </header>

                    <ul className="mt-4 space-y-2.5 border-y border-dashed border-border-warm py-3.5">
                      {order.items.map((item) => {
                        const addons = parseOrderAddons(item.addons);
                        return (
                          <li key={item.id}>
                            <p className="text-sm font-semibold text-charcoal">
                              {item.quantity}× {item.name}
                              {item.portion ? ` (${item.portion})` : ""}
                            </p>
                            {addons.length > 0 && (
                              <p className="mt-0.5 text-xs text-ink-muted">
                                + {addons.map((addon) => addon.name).join(", ")}
                              </p>
                            )}
                            {item.note && (
                              <p className="mt-0.5 text-xs italic text-ink-muted">
                                Note: {item.note}
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  <div className="mt-4 space-y-2">
                    {actionErrors[order.id] && (
                      <p role="alert" className="rounded-xl bg-status-new-bg px-3 py-2 text-xs text-status-new">
                        {actionErrors[order.id]}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => void serveOrder(order.id)}
                      disabled={isPending}
                      className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-saffron text-sm font-bold uppercase tracking-[0.14em] text-charcoal transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-50"
                    >
                      <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                      <span>{isPending ? "Updating..." : "Mark Served"}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Floor Tables */}
      <section aria-labelledby="tables-heading">
        <div className="mb-4 flex items-center gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron-deep">
            02 / Dining Room
          </p>
          <h2 id="tables-heading" className="font-serif text-2xl font-semibold text-charcoal">
            Tables
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {data.tables.map((table) => {
            const activeOrderCount = table.activeOrders.length;
            const total = table.activeOrders.reduce(
              (sum, order) => sum + order.total,
              0,
            );
            const isExpanded = expandedTableIds.includes(table.id);

            return (
              <article
                key={table.id}
                className={`overflow-hidden rounded-3xl border shadow-warm-sm transition-colors ${
                  activeOrderCount > 0
                    ? "border-saffron/60 bg-cream-card"
                    : "border-border-warm bg-cream-soft/60"
                }`}
              >
                <button
                  type="button"
                  disabled={activeOrderCount === 0}
                  aria-expanded={activeOrderCount > 0 ? isExpanded : undefined}
                  aria-controls={
                    activeOrderCount > 0 ? `table-orders-${table.id}` : undefined
                  }
                  onClick={() =>
                    setExpandedTableIds((current) =>
                      isExpanded
                        ? current.filter((id) => id !== table.id)
                        : [...current, table.id],
                    )
                  }
                  className="flex min-h-[120px] w-full flex-col justify-between p-4 text-left disabled:cursor-default"
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <span className="font-serif text-3xl font-bold text-charcoal">
                      T{table.number}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] ${
                        !table.isActive
                          ? "bg-cream text-ink-muted"
                          : activeOrderCount > 0
                            ? "bg-saffron text-charcoal"
                            : "bg-cream text-status-ready"
                      }`}
                    >
                      {!table.isActive
                        ? "Off"
                        : activeOrderCount > 0
                          ? "Busy"
                          : "Free"}
                    </span>
                  </div>

                  <div className="mt-3 flex w-full items-end justify-between">
                    <div>
                      <p className="text-xs font-medium text-ink-muted">
                        {activeOrderCount === 0
                          ? "Available"
                          : `${activeOrderCount} active · ${formatPKR(total)}`}
                      </p>
                    </div>
                    {activeOrderCount > 0 && (
                      <ChevronDown
                        className={`h-4 w-4 text-ink-muted transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>

                {isExpanded && activeOrderCount > 0 && (
                  <ul
                    id={`table-orders-${table.id}`}
                    className="space-y-3 border-t border-dashed border-border-warm bg-cream px-4 py-3 text-xs"
                  >
                    {table.activeOrders.map((order) => {
                      const badge = statusBadge(order.status);
                      return (
                        <li
                          key={order.id}
                          className="border-b border-border-warm pb-2.5 last:border-0 last:pb-0"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-charcoal">
                              #{order.id.slice(-5).toUpperCase()}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${badge.cls}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <p className="mt-1 font-medium text-charcoal">
                            {formatPKR(order.total)}
                          </p>
                          <p className="mt-0.5 text-ink-muted">
                            {order.items
                              .map((item) => `${item.quantity}× ${item.name}`)
                              .join(", ")}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
