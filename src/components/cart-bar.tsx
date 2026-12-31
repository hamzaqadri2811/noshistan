"use client";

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
  if (totalQuantity === 0) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className="fixed inset-x-0 bottom-0 z-20 border-t border-black bg-white px-4 py-4 text-left"
    >
      <span className="mx-auto flex w-full max-w-3xl items-center justify-between gap-4">
        <span>
          {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
        </span>
        <span className="font-medium">View cart · Rs. {totalPrice}</span>
      </span>
    </button>
  );
}
