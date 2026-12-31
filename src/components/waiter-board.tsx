"use client";

import { useEffect, useRef, useState } from "react";
import { markOrderServed } from "@/app/waiter/actions";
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

  return value.tables.every(
    (table: unknown) =>
      typeof table === "object" &&
      table !== null &&
      "id" in table &&
      typeof table.id === "string" &&
      "number" in table &&
      typeof table.number === "number" &&
      "name" in table &&
      (typeof table.name === "string" || table.name === null) &&
      "isActive" in table &&
      typeof table.isActive === "boolean" &&
      "activeOrders" in table &&
      Array.isArray(table.activeOrders) &&
      table.activeOrders.every(isWaiterOrder),
  );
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
    return `${minutes} min ago`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours} ${hours === 1 ? "hr" : "hrs"} ago`;
}

function statusLabel(status: WaiterActiveStatus) {
  return {
    NEW: "New",
    PREPARING: "Preparing",
    READY: "Ready",
    SERVED: "Served",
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
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>(
    "connecting",
  );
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

  const realtimeMessage =
    realtimeStatus === "connected"
      ? "Realtime connected; polling every 15 seconds."
      : realtimeStatus === "connecting"
        ? "Connecting to Realtime; polling every 15 seconds."
        : realtimeStatus === "unconfigured"
          ? "Realtime is not configured; polling every 15 seconds."
          : "Realtime disconnected; polling every 15 seconds.";

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl space-y-8 px-4 py-6">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-black pb-4">
        <div>
          <h1 className="text-2xl font-semibold">Noshistan Waiter</h1>
          <p className="mt-1 text-sm" role="status" aria-live="polite">
            {realtimeMessage}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={soundEnabled}
          onClick={toggleSound}
          className="border border-black px-3 py-2"
        >
          Sound on/off: {soundEnabled ? "On" : "Off"}
        </button>
      </header>

      {soundError && (
        <p role="alert" className="border border-black p-3 text-sm">
          {soundError}
        </p>
      )}
      {refreshError && (
        <p role="alert" className="border border-black p-3 text-sm">
          {refreshError}
        </p>
      )}

      <section aria-labelledby="ready-heading">
        <h2 id="ready-heading" className="mb-4 text-xl font-semibold">
          Ready to serve
        </h2>
        {data.readyOrders.length === 0 ? (
          <p>Nothing ready right now</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.readyOrders.map((order) => {
              const isPending = pendingOrderIds.includes(order.id);
              return (
                <article
                  key={order.id}
                  className="space-y-4 border border-black p-4"
                >
                  <header className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-all text-sm font-medium">
                        Order #{order.id}
                      </h3>
                      <p className="mt-1 text-sm">
                        Ready {formatTimeSince(order.readyAt ?? order.createdAt)}
                      </p>
                    </div>
                    <p className="shrink-0 text-3xl font-semibold">
                      Table {order.tableNumber}
                    </p>
                  </header>

                  <ul className="space-y-2 border-y border-gray-400 py-3">
                    {order.items.map((item) => (
                      <li key={item.id}>
                        <p>
                          {item.quantity} × {item.name}
                        </p>
                        {item.note && (
                          <p className="ml-4 text-sm">Note: {item.note}</p>
                        )}
                      </li>
                    ))}
                  </ul>

                  {actionErrors[order.id] && (
                    <p role="alert" className="border border-black p-2 text-sm">
                      {actionErrors[order.id]}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void serveOrder(order.id)}
                    disabled={isPending}
                    className="w-full border border-black px-4 py-3 disabled:opacity-50"
                  >
                    {isPending ? "Updating..." : "Mark Served"}
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <section aria-labelledby="tables-heading">
        <h2 id="tables-heading" className="mb-4 text-xl font-semibold">
          Tables
        </h2>
        {data.tables.length === 0 ? (
          <p>No tables found</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {data.tables.map((table) => {
              const activeOrderCount = table.activeOrders.length;
              const total = table.activeOrders.reduce(
                (sum, order) => sum + order.total,
                0,
              );
              const isExpanded = expandedTableIds.includes(table.id);

              return (
                <article key={table.id} className="border border-black">
                  <button
                    type="button"
                    disabled={activeOrderCount === 0}
                    aria-expanded={activeOrderCount > 0 ? isExpanded : undefined}
                    aria-controls={
                      activeOrderCount > 0
                        ? `table-orders-${table.id}`
                        : undefined
                    }
                    onClick={() =>
                      setExpandedTableIds((current) =>
                        isExpanded
                          ? current.filter((id) => id !== table.id)
                          : [...current, table.id],
                      )
                    }
                    className="w-full p-3 text-left disabled:cursor-default"
                  >
                    <span className="block text-2xl font-semibold">
                      Table {table.number}
                    </span>
                    {table.name && (
                      <span className="mt-1 block text-sm">{table.name}</span>
                    )}
                    <span className="mt-2 block text-sm">
                      {activeOrderCount === 0
                        ? "Free"
                        : `Busy · ${activeOrderCount} ${
                            activeOrderCount === 1 ? "active order" : "active orders"
                          } · Rs. ${total}`}
                    </span>
                    {!table.isActive && (
                      <span className="mt-1 block text-sm">Inactive</span>
                    )}
                  </button>

                  {isExpanded && activeOrderCount > 0 && (
                    <ul
                      id={`table-orders-${table.id}`}
                      className="space-y-3 border-t border-gray-400 p-3 text-sm"
                    >
                      {table.activeOrders.map((order) => (
                        <li key={order.id} className="border-b border-gray-300 pb-2 last:border-0 last:pb-0">
                          <p className="break-all">
                            Order #{order.id} · {statusLabel(order.status)}
                          </p>
                          <p>Rs. {order.total}</p>
                          <p>
                            {order.items
                              .map((item) => `${item.quantity} × ${item.name}`)
                              .join(", ")}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
