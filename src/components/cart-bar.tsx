"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { formatPKR } from "@/lib/plate-builder";

type CartBarProps = {
  totalQuantity: number;
  totalPrice: number;
  onOpen: () => void;
};

export function CartBar({
  totalQuantity,
  totalPrice,
  onOpen,
}: CartBarProps) {
  return (
    <AnimatePresence>
      {totalQuantity > 0 && (
        <motion.div
          initial={{ y: 96, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 96, opacity: 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="fixed inset-x-0 bottom-4 z-30 flex justify-center px-4"
        >
          <button
            type="button"
            onClick={onOpen}
            className="flex min-h-[60px] w-full max-w-lg items-center justify-between gap-4 rounded-full bg-charcoal px-5 py-3 text-cream shadow-plate transition-transform hover:-translate-y-0.5 active:scale-[0.99]"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-saffron text-sm font-bold text-charcoal">
                {totalQuantity}
              </span>
              <span className="text-left leading-tight">
                <span className="block text-[10px] font-medium uppercase tracking-[0.18em] text-cream/65">
                  Your bag
                </span>
                <span className="block font-serif text-lg font-semibold">
                  {formatPKR(totalPrice)}
                </span>
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-charcoal-soft px-4 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-saffron">
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              View
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
