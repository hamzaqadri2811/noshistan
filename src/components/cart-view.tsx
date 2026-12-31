"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/cart-context";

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
          ? "Could not reach the server. Please check your connection and try again. Your cart has been kept."
          : caughtError instanceof Error
            ? `${caughtError.message} Your cart has been kept.`
            : "Unable to place your order. Your cart has been kept.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-title"
      aria-busy={isSubmitting}
      className="fixed inset-0 z-30 flex flex-col bg-white"
    >
      <header className="flex items-center justify-between border-b border-black px-4 py-4">
        <h2 id="cart-title" className="text-xl font-semibold">
          Your cart
        </h2>
        <button
          type="button"
          onClick={onClose}
          disabled={isSubmitting}
          className="border border-black px-3 py-2 disabled:opacity-50"
        >
          Back to menu
        </button>
      </header>

      <div className="mx-auto w-full max-w-3xl flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {cart.items.length === 0 ? (
          <p>Your cart is empty.</p>
        ) : (
          cart.items.map((item) => (
            <article
              key={item.id}
              className="border border-gray-300 p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="font-medium">{item.name}</h3>
                  <p className="mt-1 text-sm">
                    Rs. {item.price} × {item.quantity} = Rs.{" "}
                    {item.price * item.quantity}
                  </p>
                  <button
                    type="button"
                    onClick={() => cart.removeItem(item.id)}
                    disabled={isSubmitting}
                    className="mt-2 text-sm underline disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={`Remove one ${item.name}`}
                    onClick={() => cart.decrementItem(item.id)}
                    disabled={isSubmitting}
                    className="h-9 w-9 border border-black disabled:opacity-50"
                  >
                    −
                  </button>
                  <span aria-live="polite" className="min-w-5 text-center">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Add one ${item.name}`}
                    onClick={() => cart.incrementItem(item.id)}
                    disabled={isSubmitting}
                    className="h-9 w-9 border border-black disabled:opacity-50"
                  >
                    +
                  </button>
                </div>
              </div>
              <label className="mt-3 block text-sm">
                Note (optional)
                <textarea
                  value={item.note ?? ""}
                  onChange={(event) =>
                    cart.setItemNote(item.id, event.target.value)
                  }
                  maxLength={500}
                  rows={2}
                  disabled={isSubmitting}
                  className="mt-1 block w-full border border-black bg-white px-3 py-2 text-black disabled:opacity-50"
                />
              </label>
            </article>
          ))
        )}
      </div>

      <footer className="border-t border-black px-4 py-4">
        <div className="mx-auto w-full max-w-3xl">
          <label className="mb-3 block text-sm">
            Your name (optional)
            <input
              type="text"
              value={customerName}
              onChange={(event) => setCustomerName(event.target.value)}
              maxLength={100}
              disabled={isSubmitting}
              className="mt-1 block w-full border border-black bg-white px-3 py-2 text-base text-black disabled:opacity-50"
            />
          </label>
          <p className="mb-3 flex justify-between font-medium">
            <span>Subtotal</span>
            <span>Rs. {cart.totalPrice}</span>
          </p>
          {error && (
            <p role="alert" className="mb-3 border border-black p-3 text-sm">
              {error}
            </p>
          )}
          <button
            type="button"
            onClick={placeOrder}
            disabled={isSubmitting || cart.items.length === 0}
            className="w-full border border-black px-4 py-3 disabled:opacity-50"
          >
            {isSubmitting ? "Placing order..." : "Place Order"}
          </button>
        </div>
      </footer>
    </section>
  );
}
