"use client";

import { useEffect, useRef, useState } from "react";
import {
  ChefHat,
  Clock,
  Flame,
  Radio,
  Volume2,
  VolumeX,
} from "lucide-react";
import { advanceOrderStatus } from "@/app/kitchen/actions";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { formatPKR, parseOrderAddons } from "@/lib/plate-builder";
import type { KitchenOrder } from "@/lib/kitchen-types";

type RealtimeStatus = "connecting" | "connected" | "disconnected" | "unconfigured";

function isKitchenOrder(value: unknown): value is KitchenOrder {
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
    "total" in value &&
    typeof value.total === "number" &&
    "status" in value &&
    (value.status === "NEW" || value.status === "PREPARING") &&
    "items" in value &&
    Array.isArray(value.items) &&
    value.items.every(
      (item: unknown) =>
        typeof item === "object" &&
        item !== null &&
        "id" in item &&
        typeof item.id === "string" &&
        "name" in item &&
        typeof item.name === "string" &&
        "quantity" in item &&
        typeof item.quantity === "number" &&
        "note" in item &&
        (typeof item.note === "string" || item.note === null),
    )
  );
}

function isKitchenOrderList(value: unknown): value is KitchenOrder[] {
  return Array.isArray(value) && value.every(isKitchenOrder);
}

function formatTimeSince(createdAt: string, nowMs: number) {
  const minutes = Math.max(
    0,
    Math.floor((nowMs - new Date(createdAt).getTime()) / 60_000),
  );

  if (minutes === 0) {
    return "Just now";
  }
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return `${hours}h ${rem}m`;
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

export function KitchenBoard({
  initialOrders,
}: {
  initialOrders: KitchenOrder[];
}) {
  const [orders, setOrders] = useState(initialOrders);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] =
    useState<RealtimeStatus>("connecting");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundError, setSoundError] = useState<string | null>(null);
  const [pendingOrderIds, setPendingOrderIds] = useState<string[]>([]);
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});
  const ordersRef = useRef(initialOrders);
  const seenOrderIdsRef = useRef(new Set(initialOrders.map((order) => order.id)));
  const soundEnabledRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    const clock = window.setInterval(() => setNowMs(Date.now()), 15_000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    let active = true;

    async function refreshOrders() {
      try {
        const response = await fetch("/api/kitchen/orders", {
          cache: "no-store",
        });
        if (!response.ok) {
          throw new Error(`Kitchen refresh failed with HTTP ${response.status}.`);
        }

        const result: unknown = await response.json();
        if (!isKitchenOrderList(result)) {
          throw new Error("The server returned an invalid kitchen order list.");
        }

        if (!active) {
          return;
        }

        const newOrders = result.filter(
          (order) => !seenOrderIdsRef.current.has(order.id),
        );
        for (const order of result) {
          seenOrderIdsRef.current.add(order.id);
        }

        ordersRef.current = result;
        setOrders(result);
        setRefreshError(null);

        if (
          soundEnabledRef.current &&
          newOrders.some((order) => order.status === "NEW")
        ) {
          playOrderBeep(audioContextRef.current);
        }
      } catch (error) {
        console.error("Could not refresh kitchen orders.", error);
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
          .channel("kitchen-orders")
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
      console.error("Could not enable kitchen order sounds.", error);
      setSoundError("Sound could not be enabled in this browser.");
    }
  }

  async function changeOrderStatus(orderId: string) {
    setPendingOrderIds((current) => [...current, orderId]);
    setActionErrors((current) => {
      const next = { ...current };
      delete next[orderId];
      return next;
    });

    try {
      const result = await advanceOrderStatus(orderId);
      if (!result.success) {
        setActionErrors((current) => ({ ...current, [orderId]: result.error }));
        return;
      }

      const updateOrderList = (currentOrders: KitchenOrder[]) =>
        currentOrders.flatMap((order) => {
          if (order.id !== orderId) {
            return [order];
          }
          if (result.status === "READY") {
            return [];
          }
          return [{ ...order, status: result.status }];
        });

      ordersRef.current = updateOrderList(ordersRef.current);
      setOrders(updateOrderList);
    } catch (error) {
      console.error("Could not update kitchen order status.", error);
      setActionErrors((current) => ({
        ...current,
        [orderId]: "Could not update this order. Please try again.",
      }));
    } finally {
      setPendingOrderIds((current) =>
        current.filter((pendingId) => pendingId !== orderId),
      );
    }
  }

  const newCount = orders.filter((order) => order.status === "NEW").length;
  const prepCount = orders.filter((order) => order.status === "PREPARING").length;

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border-warm pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-saffron-deep">
            Live Pass · {newCount} New · {prepCount} Preparing
          </p>
          <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-charcoal sm:text-5xl">
            Kitchen <em className="italic font-medium text-saffron">Queue.</em>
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
        <p
          role="alert"
          className="mb-4 rounded-2xl border border-status-new/30 bg-status-new-bg px-4 py-3 text-sm font-medium text-status-new"
        >
          {soundError}
        </p>
      )}
      {refreshError && (
        <p
          role="alert"
          className="mb-4 rounded-2xl border border-saffron/40 bg-saffron-soft px-4 py-3 text-sm font-medium text-charcoal"
        >
          {refreshError}
        </p>
      )}

      {orders.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border-warm bg-cream-card px-6 py-20 text-center shadow-warm-sm">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-cream-soft text-saffron-deep">
            <ChefHat className="h-8 w-8" aria-hidden="true" />
          </span>
          <h2 className="mt-5 font-serif text-3xl font-semibold text-charcoal">
            All caught up.
          </h2>
          <p className="mt-2 max-w-sm text-sm text-ink-muted">
            No active tickets in the pass right now. New table orders will chime
            in here automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {orders.map((order) => {
            const isPending = pendingOrderIds.includes(order.id);
            const isNew = order.status === "NEW";
            const shortId = order.id.slice(-5).toUpperCase();

            return (
              <article
                key={order.id}
                className={`flex flex-col justify-between overflow-hidden rounded-3xl border border-border-warm border-l-[6px] bg-cream-card p-5 shadow-warm-sm ${
                  isNew ? "border-l-status-new" : "border-l-saffron"
                }`}
              >
                <div>
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] ${
                          isNew
                            ? "bg-status-new-bg text-status-new"
                            : "bg-status-prep-bg text-status-prep"
                        }`}
                      >
                        <Flame className="h-3 w-3" aria-hidden="true" />
                        {isNew ? "New Ticket" : "Preparing"}
                      </span>
                      <p className="mt-2 text-xs font-medium text-ink-muted">
                        #{shortId}
                        {order.customerName ? ` · ${order.customerName}` : ""}
                      </p>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal">
                        <Clock className="h-3.5 w-3.5 text-saffron-deep" aria-hidden="true" />
                        {formatTimeSince(order.createdAt, nowMs)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                        Table
                      </span>
                      <span className="font-serif text-5xl font-bold leading-none text-charcoal">
                        {order.tableNumber}
                      </span>
                    </div>
                  </header>

                  <ul className="mt-4 space-y-3 border-y border-dashed border-border-warm py-4">
                    {order.items.map((item) => {
                      const addons = parseOrderAddons(item.addons);
                      return (
                        <li key={item.id}>
                          <p className="text-base font-semibold leading-snug text-charcoal">
                            <span className="mr-2 inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-charcoal px-1.5 text-xs font-bold text-cream">
                              {item.quantity}
                            </span>
                            {item.name}
                          </p>
                          {(item.portion || addons.length > 0) && (
                            <div className="ml-8 mt-1.5 flex flex-wrap gap-1.5">
                              {item.portion && (
                                <span className="rounded-full bg-saffron-soft px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-saffron-deep">
                                  {item.portion}
                                </span>
                              )}
                              {addons.map((addon) => (
                                <span
                                  key={addon.id}
                                  className="rounded-full bg-cream-soft px-2.5 py-0.5 text-[11px] font-medium text-charcoal"
                                >
                                  + {addon.name}
                                </span>
                              ))}
                            </div>
                          )}
                          {item.note && (
                            <p className="ml-8 mt-1.5 rounded-xl bg-saffron-soft/60 px-2.5 py-1 text-xs font-medium text-charcoal">
                              Note: {item.note}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
                    <span>Ticket total</span>
                    <span className="font-serif text-lg font-bold tracking-normal text-charcoal">
                      {formatPKR(order.total)}
                    </span>
                  </div>

                  {actionErrors[order.id] && (
                    <p
                      role="alert"
                      className="rounded-xl bg-status-new-bg px-3 py-2 text-xs font-medium text-status-new"
                    >
                      {actionErrors[order.id]}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => void changeOrderStatus(order.id)}
                    disabled={isPending}
                    className={`min-h-[52px] w-full rounded-full text-sm font-bold uppercase tracking-[0.14em] transition-colors disabled:opacity-50 ${
                      isNew
                        ? "bg-charcoal text-cream hover:bg-saffron hover:text-charcoal"
                        : "bg-saffron text-charcoal hover:bg-status-ready hover:text-cream"
                    }`}
                  >
                    {isPending
                      ? "Updating..."
                      : isNew
                        ? "Start Preparing"
                        : "Mark Ready"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
