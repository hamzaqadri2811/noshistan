"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BellRing,
  Check,
  ChefHat,
  Clock,
  Receipt,
  UtensilsCrossed,
  XCircle,
} from "lucide-react";
import { BrandWordmark } from "@/components/brand-wordmark";
import type { OrderStatus } from "@/generated/prisma/enums";
import type { OrderSummary } from "@/lib/order-types";
import { formatPKR } from "@/lib/plate-builder";

const statusMeta: Record<
  OrderStatus,
  { headline: string; accent: string; description: string; step: number }
> = {
  NEW: {
    headline: "Order received.",
    accent: "We're on it.",
    description: "Your ticket just landed in the kitchen queue.",
    step: 0,
  },
  PREPARING: {
    headline: "Cooking fresh",
    accent: "over the flame.",
    description: "Our chefs are searing, simmering, and plating your order.",
    step: 1,
  },
  READY: {
    headline: "Hot & ready",
    accent: "for your table.",
    description: "Your waiter is picking up your tray right now.",
    step: 2,
  },
  SERVED: {
    headline: "Enjoy every",
    accent: "single bite.",
    description: "Your order has been served. Need anything else? Just scan again.",
    step: 3,
  },
  PAID: {
    headline: "Paid — thank you",
    accent: "for dining.",
    description: "We loved hosting you at Noshistan. Come back hungry!",
    step: 3,
  },
  CANCELLED: {
    headline: "Order",
    accent: "cancelled.",
    description: "This order was cancelled. Please speak with our team if you need help.",
    step: -1,
  },
};

const timelineSteps = [
  { key: "NEW", label: "Received", icon: Receipt },
  { key: "PREPARING", label: "Preparing", icon: ChefHat },
  { key: "READY", label: "Ready", icon: BellRing },
  { key: "SERVED", label: "Served", icon: UtensilsCrossed },
];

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
    "createdAt" in value &&
    typeof value.createdAt === "string" &&
    "items" in value &&
    Array.isArray(value.items)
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

  const meta = statusMeta[order.status];
  const shortId = order.orderId.slice(-6).toUpperCase();
  const formattedTime = new Date(order.createdAt).toLocaleTimeString("en-PK", {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <div className="min-h-screen bg-cream-grain pb-16">
      <header className="border-b border-border-warm bg-cream/95">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4 px-5 py-3">
          <BrandWordmark href="/" size="sm" />
          <span className="inline-flex min-h-[34px] items-center rounded-full bg-saffron px-4 text-xs font-bold uppercase tracking-[0.16em] text-charcoal">
            Table {order.tableNumber}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl px-5 pt-10">
        {/* Live Status Hero */}
        <motion.div
          key={order.status}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="text-center"
        >
          <p className="inline-flex items-center gap-2 rounded-full bg-charcoal px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-cream">
            {order.status === "CANCELLED" ? (
              <XCircle className="h-3.5 w-3.5 text-status-new" aria-hidden="true" />
            ) : (
              <span
                className="h-2 w-2 rounded-full bg-saffron animate-pulse"
                aria-hidden="true"
              />
            )}
            Order #{shortId} · {formattedTime}
          </p>

          <h1
            role="status"
            aria-live="polite"
            className="mt-6 font-serif text-[clamp(2.5rem,7vw,4.6rem)] font-semibold leading-[0.98] tracking-[-0.03em] text-charcoal"
          >
            {meta.headline}{" "}
            <em className="italic font-medium text-saffron">{meta.accent}</em>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-muted sm:text-base">
            {meta.description}
          </p>
        </motion.div>

        {refreshFailed && (
          <p className="mt-6 rounded-2xl border border-saffron/40 bg-saffron-soft/60 px-4 py-3 text-center text-xs font-medium text-charcoal">
            Connection hiccup — showing the latest saved status and retrying automatically.
          </p>
        )}

        {/* Animated Progress Stepper */}
        {meta.step >= 0 && (
          <section
            aria-label="Order progress"
            className="mt-10 rounded-3xl border border-border-warm bg-cream-card p-6 shadow-warm-sm"
          >
            <div className="relative grid grid-cols-4 gap-2">
              {/* Background Line */}
              <div
                aria-hidden="true"
                className="absolute left-[12.5%] right-[12.5%] top-6 h-0.5 bg-border-warm"
              />
              {/* Active Animated Saffron Fill */}
              <motion.div
                aria-hidden="true"
                initial={false}
                animate={{
                  width: `${(Math.min(3, meta.step) / 3) * 75}%`,
                }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-[12.5%] top-6 h-0.5 bg-saffron"
              />

              {timelineSteps.map((step, index) => {
                const Icon = step.icon;
                const isDone = meta.step > index || order.status === "PAID";
                const isCurrent = meta.step === index && order.status !== "PAID";
                return (
                  <div
                    key={step.key}
                    className="relative z-10 flex flex-col items-center text-center"
                  >
                    <motion.div
                      animate={{
                        scale: isCurrent ? 1.12 : 1,
                      }}
                      transition={{ type: "spring", stiffness: 320, damping: 22 }}
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-2 transition-colors ${
                        isDone
                          ? "border-saffron bg-saffron text-charcoal"
                          : isCurrent
                            ? "border-saffron bg-charcoal text-saffron shadow-warm-sm"
                            : "border-border-warm bg-cream text-ink-muted"
                      }`}
                    >
                      {isDone ? (
                        <Check className="h-5 w-5 stroke-[2.75]" aria-hidden="true" />
                      ) : (
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      )}
                    </motion.div>
                    <span
                      className={`mt-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] ${
                        isDone || isCurrent ? "text-charcoal" : "text-ink-muted"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Receipt-Style Card */}
        <section
          aria-label="Order receipt"
          className="mt-8 overflow-hidden rounded-3xl border border-border-warm bg-cream-card shadow-warm"
        >
          <div className="bg-charcoal px-6 py-5 text-cream">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-saffron">
                  Noshistan Receipt
                </p>
                <p className="mt-1 font-serif text-xl font-semibold">
                  Table {order.tableNumber}
                  {order.customerName ? ` · ${order.customerName}` : ""}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-charcoal-soft px-3 py-1.5 text-[11px] font-medium text-cream/80">
                <Clock className="h-3.5 w-3.5 text-saffron" aria-hidden="true" />
                Live updates
              </span>
            </div>
          </div>

          <ul className="divide-y divide-dashed divide-border-warm px-6 py-2">
            {order.items.map((item) => (
              <li key={item.id} className="py-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-serif text-lg font-semibold text-charcoal">
                      <span className="mr-2 font-sans text-sm font-bold text-saffron-deep">
                        {item.quantity}×
                      </span>
                      {item.name}
                    </p>
                    {item.portion && (
                      <span className="mt-1 inline-block rounded-full bg-saffron-soft px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-saffron-deep">
                        {item.portion}
                      </span>
                    )}
                    {item.addons.length > 0 && (
                      <ul className="mt-1.5 flex flex-wrap gap-1.5">
                        {item.addons.map((addon) => (
                          <li
                            key={addon.id}
                            className="rounded-full bg-cream-soft px-2.5 py-0.5 text-[11px] font-medium text-ink-muted"
                          >
                            + {addon.name}
                          </li>
                        ))}
                      </ul>
                    )}
                    {item.note && (
                      <p className="mt-1.5 text-xs italic text-ink-muted">
                        Note: {item.note}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-serif text-lg font-semibold text-charcoal">
                    {formatPKR(item.priceAtOrder * item.quantity)}
                  </span>
                </div>
              </li>
            ))}
          </ul>

          <div className="border-t-2 border-dashed border-border-warm bg-cream-soft/50 px-6 py-5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-muted">
                Total due
              </span>
              <span className="font-serif text-3xl font-bold text-charcoal">
                {formatPKR(order.total)}
              </span>
            </div>
            <p className="mt-1 text-right text-[11px] text-ink-muted">
              Pay with cash or card at your table or cashier desk.
            </p>
          </div>
        </section>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/menu/${order.tableNumber}`}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-charcoal px-6 text-sm font-semibold text-cream transition-colors hover:bg-saffron hover:text-charcoal"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Order more items
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[48px] items-center rounded-full border border-charcoal/25 px-6 text-sm font-semibold text-charcoal transition-colors hover:border-charcoal"
          >
            Back to home
          </Link>
        </div>
      </main>
    </div>
  );
}
