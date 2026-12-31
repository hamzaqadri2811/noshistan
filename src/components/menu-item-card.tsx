"use client";

import { useCart } from "@/components/cart-context";
import type { MenuEntry } from "@/lib/menu-types";

export function MenuItemCard({ item }: { item: MenuEntry }) {
  const cart = useCart();
  const cartItem = cart.items.find((entry) => entry.id === item.id);

  return (
    <li className="flex items-start justify-between gap-4 border border-gray-300 p-4">
      <div className="min-w-0">
        <h3 className="font-medium">{item.name}</h3>
        <p className="mt-1 text-sm">{item.description}</p>
        <p className="mt-2 text-sm">Rs. {item.price}</p>
      </div>
      {cartItem ? (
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
            {cartItem.quantity}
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
      ) : (
        <button
          type="button"
          onClick={() => cart.addItem(item)}
          className="shrink-0 border border-black px-3 py-2 text-sm"
        >
          Add
        </button>
      )}
    </li>
  );
}
