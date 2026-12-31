"use client";

import Image from "next/image";
import { Plus, Minus, SlidersHorizontal } from "lucide-react";
import { useCart } from "@/components/cart-context";
import { SpiceIndicator } from "@/components/spice-indicator";
import type { MenuEntry } from "@/lib/menu-types";
import {
  formatPKR,
  getCategoryImage,
  isCustomizableCategory,
} from "@/lib/plate-builder";

type MenuItemCardProps = {
  item: MenuEntry;
  onCustomize: (item: MenuEntry) => void;
  onQuickAdd: (item: MenuEntry) => void;
};

export function MenuItemCard({
  item,
  onCustomize,
  onQuickAdd,
}: MenuItemCardProps) {
  const cart = useCart();
  const isCustomizable = isCustomizableCategory(item.categoryName);
  const matchingEntries = cart.items.filter((entry) => entry.id === item.id);
  const totalQty = matchingEntries.reduce((sum, entry) => sum + entry.quantity, 0);
  const simpleCartEntry = !isCustomizable
    ? cart.items.find((entry) => entry.id === item.id && entry.addons.length === 0)
    : undefined;

  return (
    <li className="group flex h-full flex-col rounded-3xl border border-border-warm bg-cream-card p-3.5 shadow-warm-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-warm sm:p-4">
      <button
        type="button"
        onClick={() => (isCustomizable ? onCustomize(item) : onQuickAdd(item))}
        className="relative mx-auto aspect-square w-full max-w-[168px] overflow-hidden rounded-full border-2 border-cream-soft shadow-warm-sm"
        aria-label={
          isCustomizable
            ? `Customize ${item.name}`
            : `Add ${item.name} to bag`
        }
      >
        <Image
          src={item.imageUrl ?? getCategoryImage(item.categoryName)}
          alt={item.name}
          fill
          sizes="(max-width: 640px) 42vw, 180px"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {totalQty > 0 && (
          <span className="absolute right-2 top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-charcoal px-1.5 text-xs font-bold text-cream shadow-warm-sm ring-2 ring-saffron">
            {totalQty}
          </span>
        )}
      </button>

      <div className="mt-3.5 flex flex-1 flex-col text-center">
        <div className="flex items-center justify-center gap-1.5">
          <SpiceIndicator level={item.spiceLevel} />
          {item.isFeatured && (
            <span className="rounded-full bg-saffron-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-saffron-deep">
              Popular
            </span>
          )}
        </div>

        <h3 className="mt-1.5 font-serif text-lg font-semibold leading-snug text-charcoal sm:text-xl">
          {item.name}
        </h3>
        <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-ink-muted">
          {item.description}
        </p>

        <div className="mt-3.5 flex flex-col items-center gap-2.5 border-t border-border-warm pt-3 sm:flex-row sm:justify-between">
          <span className="font-serif text-base font-bold text-charcoal sm:text-lg">
            {formatPKR(item.price)}
          </span>

          {simpleCartEntry ? (
            <div className="flex items-center gap-1.5 rounded-full bg-charcoal p-1 text-cream">
              <button
                type="button"
                aria-label={`Remove one ${item.name}`}
                onClick={() => cart.decrementItem(simpleCartEntry.cartKey)}
                className="flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-charcoal-soft"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <span
                aria-live="polite"
                className="min-w-5 text-center text-xs font-bold"
              >
                {simpleCartEntry.quantity}
              </span>
              <button
                type="button"
                aria-label={`Add one ${item.name}`}
                onClick={() => cart.incrementItem(simpleCartEntry.cartKey)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-saffron text-charcoal transition-colors hover:bg-cream"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : isCustomizable ? (
            <button
              type="button"
              onClick={() => onCustomize(item)}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full bg-saffron px-3.5 text-xs font-semibold text-charcoal transition-colors hover:bg-charcoal hover:text-cream sm:w-auto"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{totalQty > 0 ? "Add more" : "Build"}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onQuickAdd(item)}
              className="inline-flex min-h-[38px] w-full items-center justify-center gap-1 rounded-full bg-saffron px-4 text-xs font-semibold text-charcoal transition-colors hover:bg-charcoal hover:text-cream sm:w-auto"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
