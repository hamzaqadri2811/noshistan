"use client";

import { useCart } from "@/components/cart-context";

type CartViewProps = {
  onClose: () => void;
};

export function CartView({ onClose }: CartViewProps) {
  const cart = useCart();

  return (
    <section
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-title"
      className="fixed inset-0 z-30 flex flex-col bg-white"
    >
      <header className="flex items-center justify-between border-b border-black px-4 py-4">
        <h2 id="cart-title" className="text-xl font-semibold">
          Your cart
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="border border-black px-3 py-2"
        >
          Back to menu
        </button>
      </header>

      <div className="mx-auto w-full max-w-3xl flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {cart.items.map((item) => (
          <article
            key={item.id}
            className="flex items-start justify-between gap-4 border border-gray-300 p-4"
          >
            <div className="min-w-0">
              <h3 className="font-medium">{item.name}</h3>
              <p className="mt-1 text-sm">
                Rs. {item.price} × {item.quantity} = Rs.{" "}
                {item.price * item.quantity}
              </p>
              <button
                type="button"
                onClick={() => cart.removeItem(item.id)}
                className="mt-2 text-sm underline"
              >
                Remove
              </button>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                aria-label={`Remove one ${item.name}`}
                onClick={() => cart.decrementItem(item.id)}
                className="h-9 w-9 border border-black"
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
                className="h-9 w-9 border border-black"
              >
                +
              </button>
            </div>
          </article>
        ))}
      </div>

      <footer className="border-t border-black px-4 py-4">
        <div className="mx-auto w-full max-w-3xl">
          <p className="mb-3 flex justify-between font-medium">
            <span>Subtotal</span>
            <span>Rs. {cart.totalPrice}</span>
          </p>
          <button
            type="button"
            disabled
            className="w-full border border-black px-4 py-3"
          >
            Ordering coming next
          </button>
        </div>
      </footer>
    </section>
  );
}
