"use client";

import { useEffect, useRef, useState } from "react";
import { advanceOrderStatus } from "@/app/kitchen/actions";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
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

function formatTimeSince(createdAt: string) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(createdAt).getTime()) / 60_000),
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
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<RealtimeStatus>(
    "connecting",
  );
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [soundError, setSoundError] = useState<string | null>(null);
  const [pendingOrderIds, setPendingOrderIds] = useState<string[]>([]);
  const [actionErrors, setActionErrors] = useState<Record<string, string>>({});
  const ordersRef = useRef(initialOrders);
  const seenOrderIdsRef = useRef(new Set(initialOrders.map((order) => order.id)));
  const soundEnabledRef = useRef(false);
  const audioContextRef = useRef<AudioContext | null>(null);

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

  const realtimeMessage =
    realtimeStatus === "connected"
      ? "Realtime connected; polling every 15 seconds."
      : realtimeStatus === "connecting"
        ? "Connecting to Realtime; polling every 15 seconds."
        : realtimeStatus === "unconfigured"
          ? "Realtime is not configured; polling every 15 seconds."
          : "Realtime disconnected; polling every 15 seconds.";

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-6">
      <header className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-black pb-4">
        <div>
          <h1 className="text-2xl font-semibold">Noshistan Kitchen</h1>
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
        <p role="alert" className="mb-4 border border-black p-3 text-sm">
          {soundError}
        </p>
      )}
      {refreshError && (
        <p role="alert" className="mb-4 border border-black p-3 text-sm">
          {refreshError}
        </p>
      )}

      {orders.length === 0 ? (
        <p>No orders right now</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => {
            const isPending = pendingOrderIds.includes(order.id);
            return (
              <article
                key={order.id}
                className="space-y-4 border border-black p-4"
              >
                <header className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="break-all text-sm font-medium">
                      Order #{order.id}
                    </h2>
                    {order.customerName && (
                      <p className="mt-1">{order.customerName}</p>
                    )}
                    <p className="mt-1 text-sm">
                      {formatTimeSince(order.createdAt)}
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

                <p className="flex justify-between font-medium">
                  <span>Total</span>
                  <span>Rs. {order.total}</span>
                </p>

                {actionErrors[order.id] && (
                  <p role="alert" className="border border-black p-2 text-sm">
                    {actionErrors[order.id]}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => void changeOrderStatus(order.id)}
                  disabled={isPending}
                  className="w-full border border-black px-4 py-3 disabled:opacity-50"
                >
                  {isPending
                    ? "Updating..."
                    : order.status === "NEW"
                      ? "Start Preparing"
                      : "Mark Ready"}
                </button>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
