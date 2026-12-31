"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/components/cart-context";
import { formatPKR, getCategoryImage } from "@/lib/plate-builder";

type CartViewProps = {
  tableNumber: number;
  onClose: () => void;
};

function isOrderResponse(value: unknown): value is { orderId: string } {
  return (
    typeof value === "object" &&
    value !== null &&
    "orderId" in value &&
    typeof value.orderId === "string"
  );
}

function getErrorMessage(value: unknown) {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }
  return "Unable to place your order. Please try again.";
}

export function CartView({ tableNumber, onClose }: CartViewProps) {
  const cart = useCart();
  const router = useRouter();
  const [customerName, setCustomerName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function placeOrder() {
    if (isSubmitting || cart.items.length === 0) {
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tableNumber,
          customerName: customerName.trim() || undefined,
          items: cart.items.map((item) => ({
            menuItemId: item.id,
            quantity: item.quantity,
            portion: item.portion,
            addonIds: item.addons.map((addon) => addon.id),
            note: item.note?.trim() || undefined,
          })),
        }),
      });
      const result: unknown = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(result));
      }
      if (!isOrderResponse(result)) {
        throw new Error("The server returned an invalid order confirmation.");
      }

      cart.clear();
      router.push(`/order/${encodeURIComponent(result.orderId)}`);
    } catch (caughtError) {
      console.error("Order placement failed.", caughtError);
      setError(
        caughtError instanceof TypeError
          ? "Could not reach the server. Please check your connection and try again. Your bag has been kept."
          : caughtError instanceof Error
            ? `${caughtError.message} Your bag has been kept.`
            : "Unable to place your order. Your bag has been kept.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-title"
      aria-busy={isSubmitting}
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
    >
      <motion.button
        type="button"
        aria-label="Close bag"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => !isSubmitting && onClose()}
        className="absolute inset-0 cursor-default bg-charcoal/70"
      />

      <motion.section
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className="relative z-10 flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[2rem] bg-cream shadow-plate sm:rounded-[2rem]"
      >
        <header className="flex items-center justify-between border-b border-border-warm px-5 py-4 sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-saffron-deep">
              Table {tableNumber}
            </p>
            <h2
              id="cart-title"
              className="font-serif text-2xl font-semibold text-charcoal"
            >
              Your bag
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Back to menu"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border-warm bg-cream-card text-charcoal transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4 sm:px-6">
          {cart.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border-warm bg-cream-card px-6 py-12 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-cream-soft text-ink-muted">
                <ShoppingBag className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-4 font-serif text-xl font-semibold text-charcoal">
                Your bag is empty
              </p>
              <p className="mt-1 text-sm text-ink-muted">
                Tap any dish on the menu to build your plate.
              </p>
            </div>
          ) : (
            cart.items.map((item) => (
              <article
                key={item.cartKey}
                className="rounded-3xl border border-border-warm bg-cream-card p-4 shadow-warm-sm"
              >
                <div className="flex items-start gap-3.5">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-cream-soft">
                    <Image
                      src={item.imageUrl ?? getCategoryImage(item.categoryName)}
                      alt={item.name}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-lg font-semibold leading-snug text-charcoal">
                        {item.name}
                      </h3>
                      <span className="shrink-0 font-serif text-base font-bold text-charcoal">
                        {formatPKR(item.price * item.quantity)}
                      </span>
                    </div>

                    {item.portionLabel && (
                      <span className="mt-1 inline-block rounded-full bg-saffron-soft px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-saffron-deep">
                        {item.portionLabel}
                      </span>
                    )}

                    {item.addons.length > 0 && (
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {item.addons.map((addon) => (
                          <li
                            key={addon.id}
                            className="rounded-full bg-cream-soft px-2.5 py-0.5 text-[11px] font-medium text-charcoal"
                          >
                            + {addon.name}
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 rounded-full bg-cream-soft p-1">
                        <button
                          type="button"
                          aria-label={`Remove one ${item.name}`}
                          onClick={() => cart.decrementItem(item.cartKey)}
                          disabled={isSubmitting}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-cream-card text-charcoal transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-50"
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <span
                          aria-live="polite"
                          className="min-w-6 text-center text-xs font-bold text-charcoal"
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Add one ${item.name}`}
                          onClick={() => cart.incrementItem(item.cartKey)}
                          disabled={isSubmitting}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-charcoal text-cream transition-colors hover:bg-saffron hover:text-charcoal disabled:opacity-50"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => cart.removeItem(item.cartKey)}
                        disabled={isSubmitting}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-status-new-bg hover:text-status-new disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>

                <label className="mt-3 block">
                  <span className="sr-only">Note for {item.name}</span>
                  <input
                    type="text"
                    value={item.note ?? ""}
                    onChange={(event) =>
                      cart.setItemNote(item.cartKey, event.target.value)
                    }
                    maxLength={500}
                    placeholder="Add a note for the kitchen..."
                    disabled={isSubmitting}
                    className="w-full rounded-full border border-border-warm bg-cream px-4 py-2 text-xs text-charcoal placeholder:text-ink-muted/70 disabled:opacity-50"
                  />
                </label>
              </article>
            ))
          )}
        </div>

        <footer className="border-t border-border-warm bg-cream-card px-5 py-4 sm:px-6">
          <label className="mb-3 block">
            <span className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
              Your name (optional)
            </span>
            <input
              type="text"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              maxLength={100}
              placeholder="So we can greet you at the table"
              disabled={isSubmitting}
              className="mt-1.5 block min-h-[44px] w-full rounded-full border border-border-warm bg-cream px-4 text-sm text-charcoal placeholder:text-ink-muted/70 disabled:opacity-50"
            />
          </label>

          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Total
            </span>
            <span className="font-serif text-3xl font-bold text-charcoal">
              {formatPKR(cart.totalPrice)}
            </span>
          </div>

          {error && (
            <p
              role="alert"
              className="mb-3 rounded-2xl border border-status-new/30 bg-status-new-bg px-4 py-2.5 text-xs font-medium text-status-new"
            >
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={placeOrder}
            disabled={isSubmitting || cart.items.length === 0}
            className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-saffron px-6 text-sm font-bold uppercase tracking-[0.12em] text-charcoal shadow-warm-sm transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-50"
          >
            <span>{isSubmitting ? "Sending to kitchen..." : "Place Order"}</span>
            {!isSubmitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
          </button>
        </footer>
      </motion.section>
    </div>
  );
}
