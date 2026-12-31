"use client";

import { useEffect, useState } from "react";
import type { OrderStatus } from "@/generated/prisma/enums";
import type { OrderSummary } from "@/lib/order-types";

const statusLabels: Record<OrderStatus, string> = {
  NEW: "Order received",
  PREPARING: "Being prepared",
  READY: "Ready",
  SERVED: "Served",
  PAID: "Paid",
  CANCELLED: "Cancelled",
};

function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    value === "NEW" ||
    value === "PREPARING" ||
    value === "READY" ||
    value === "SERVED" ||
    value === "PAID" ||
    value === "CANCELLED"
  );
}

function isOrderSummary(value: unknown): value is OrderSummary {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "orderId" in value &&
    typeof value.orderId === "string" &&
    "tableNumber" in value &&
    typeof value.tableNumber === "number" &&
    "total" in value &&
    typeof value.total === "number" &&
    "status" in value &&
    isOrderStatus(value.status) &&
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
        "priceAtOrder" in item &&
        typeof item.priceAtOrder === "number",
    )
  );
}

export function OrderStatusView({
  initialOrder,
}: {
  initialOrder: OrderSummary;
}) {
  const [order, setOrder] = useState(initialOrder);
  const [refreshFailed, setRefreshFailed] = useState(false);

  useEffect(() => {
    let isMounted = true;
    let timer: ReturnType<typeof setTimeout>;

    async function refreshStatus() {
      try {
        const response = await fetch(
          `/api/orders/${encodeURIComponent(initialOrder.orderId)}`,
          { cache: "no-store" },
        );
        if (!response.ok) {
          throw new Error(`Status refresh failed with HTTP ${response.status}.`);
        }

        const updatedOrder: unknown = await response.json();
        if (!isOrderSummary(updatedOrder)) {
          throw new Error("The server returned an invalid order status.");
        }

        if (isMounted) {
          setOrder(updatedOrder);
          setRefreshFailed(false);
        }
      } catch (error) {
        console.error("Unable to refresh the order status.", error);
        if (isMounted) {
          setRefreshFailed(true);
        }
      }

      if (isMounted) {
        timer = setTimeout(refreshStatus, 5000);
      }
    }

    timer = setTimeout(refreshStatus, 5000);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [initialOrder.orderId]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 py-6">
      <header className="mb-6 border-b border-black pb-4">
        <p className="text-sm">Noshistan</p>
        <h1 className="mt-1 text-2xl font-semibold">
          Order #{order.orderId}
        </h1>
        <p className="mt-1">Table {order.tableNumber}</p>
      </header>

      <p role="status" aria-live="polite" className="mb-6 text-lg font-medium">
        {statusLabels[order.status]}
      </p>
      {refreshFailed && (
        <p className="mb-4 border border-black p-3 text-sm">
          Could not refresh the order status. Showing the latest available
          status.
        </p>
      )}

      <section aria-label="Order items">
        <ul className="space-y-3">
          {order.items.map((item) => (
            <li
              key={item.id}
              className="flex justify-between gap-4 border border-gray-300 p-4"
            >
              <span>
                {item.name} × {item.quantity}
              </span>
              <span>Rs. {item.priceAtOrder * item.quantity}</span>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-6 flex justify-between border-t border-black pt-4 text-lg font-medium">
        <span>Total</span>
        <span>Rs. {order.total}</span>
      </p>
    </main>
  );
}
