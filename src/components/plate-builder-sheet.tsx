"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Check, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { SpiceIndicator } from "@/components/spice-indicator";
import type { MenuEntry } from "@/lib/menu-types";
import {
  ADDON_CATALOG,
  ADDON_GROUPS,
  PORTION_OPTIONS,
  calculatePlateUnitPrice,
  calculatePortionPrice,
  formatPKR,
  getCategoryImage,
  type AddonGroup,
  type AddonItem,
  type PortionId,
  type SelectedAddon,
} from "@/lib/plate-builder";

type PlateBuilderSheetProps = {
  item: MenuEntry | null;
  onClose: () => void;
  onConfirm: (payload: {
    item: MenuEntry;
    portion: PortionId;
    addons: SelectedAddon[];
    quantity: number;
    note: string;
  }) => void;
};

function getOrbitalPosition(index: number, total: number, radiusPx: number) {
  const startAngle = -50;
  const angleDeg =
    total === 1 ? -35 : startAngle + (index * 360) / Math.max(total, 1);
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Math.cos(rad) * radiusPx,
    y: Math.sin(rad) * radiusPx,
  };
}

export function PlateBuilderSheet({
  item,
  onClose,
  onConfirm,
}: PlateBuilderSheetProps) {
  return (
    <AnimatePresence>
      {item && (
        <PlateBuilderModal
          key={item.id}
          item={item}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      )}
    </AnimatePresence>
  );
}

function PlateBuilderModal({
  item,
  onClose,
  onConfirm,
}: {
  item: MenuEntry;
  onClose: () => void;
  onConfirm: PlateBuilderSheetProps["onConfirm"];
}) {
  const [portion, setPortion] = useState<PortionId>("single");
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [activeGroup, setActiveGroup] = useState<AddonGroup>("Sides");
  const [quantity, setQuantity] = useState(1);
  const [note, setNote] = useState("");
  const [isPacking, setIsPacking] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPacking) {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [isPacking, onClose]);

  const selectedAddons: AddonItem[] = selectedAddonIds.flatMap((id) => {
    const found = ADDON_CATALOG.find((entry) => entry.id === id);
    return found ? [found] : [];
  });

  function toggleAddon(addonId: string) {
    setSelectedAddonIds((current) =>
      current.includes(addonId)
        ? current.filter((id) => id !== addonId)
        : [...current, addonId],
    );
  }

  function handleAddToBag() {
    if (isPacking) {
      return;
    }
    setIsPacking(true);

    const payload = {
      item,
      portion,
      addons: selectedAddons.map((addon) => ({
        id: addon.id,
        name: addon.name,
        price: addon.price,
        group: addon.group,
      })),
      quantity,
      note,
    };

    window.setTimeout(() => {
      onConfirm(payload);
    }, 680);
  }

  const unitPrice = calculatePlateUnitPrice(
    item.price,
    portion,
    selectedAddonIds,
  );
  const totalPrice = unitPrice * quantity;
  const groupAddons = ADDON_CATALOG.filter(
    (entry) => entry.group === activeGroup,
  );
  const portionScale =
    portion === "family" ? 1.07 : portion === "double" ? 1.02 : 0.94;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="plate-builder-title"
    >
      {/* Backdrop */}
      <motion.button
        type="button"
        aria-label="Close plate builder"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => !isPacking && onClose()}
        className="absolute inset-0 cursor-default bg-charcoal/70"
      />

      {/* Bottom Sheet / Modal */}
      <motion.div
        initial={{ y: "100%", opacity: 0.9 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0.9 }}
        transition={{ type: "spring", stiffness: 320, damping: 32 }}
        className="relative z-10 flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[2rem] bg-cream shadow-plate sm:rounded-[2rem]"
      >
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border-warm px-5 pb-3.5 pt-4 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-saffron-deep">
              Pick your plate
            </p>
            <h2
              id="plate-builder-title"
              className="mt-0.5 truncate font-serif text-2xl font-semibold text-charcoal sm:text-3xl"
            >
              {item.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPacking}
            aria-label="Close"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border-warm bg-cream-card text-charcoal transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-6 pt-4 sm:px-6">
          {/* Interactive Plate Graphic */}
          <div className="relative mx-auto flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
            {/* Plate Outer Ceramic Rim */}
            <motion.div
              animate={
                isPacking
                  ? { scale: 0.3, y: 90, opacity: 0 }
                  : { scale: 1, y: 0, opacity: 1 }
              }
              transition={{ duration: 0.48, ease: [0.32, 0, 0.67, 0] }}
              className="relative flex h-full w-full items-center justify-center"
            >
              <div className="absolute inset-1 rounded-full border-2 border-border-warm bg-cream-card shadow-plate" />
              <div className="absolute inset-4 rounded-full border border-dashed border-saffron/45" />
              <div className="absolute inset-7 rounded-full bg-cream-soft/55" />

              {/* Main Dish in Center */}
              <motion.div
                animate={{ scale: portionScale }}
                transition={{ type: "spring", stiffness: 280, damping: 24 }}
                className="relative z-10 h-36 w-36 overflow-hidden rounded-full border-4 border-cream-card shadow-warm sm:h-40 sm:w-40"
              >
                <Image
                  src={item.imageUrl ?? getCategoryImage(item.categoryName)}
                  alt={item.name}
                  fill
                  sizes="160px"
                  className="object-cover"
                />
              </motion.div>

              {/* Flying Orbital Add-ons */}
              <AnimatePresence>
                {selectedAddons.map((addon, idx) => {
                  const pos = getOrbitalPosition(
                    idx,
                    selectedAddons.length,
                    selectedAddons.length > 5 ? 104 : 96,
                  );
                  return (
                    <motion.button
                      key={addon.id}
                      type="button"
                      onClick={() => toggleAddon(addon.id)}
                      aria-label={`Remove ${addon.name} from plate`}
                      initial={{
                        opacity: 0,
                        scale: 0.35,
                        x: 0,
                        y: 120,
                        rotate: -18,
                      }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                        x: pos.x,
                        y: pos.y,
                        rotate: idx % 2 === 0 ? -5 : 5,
                      }}
                      exit={{
                        opacity: 0,
                        scale: 0.25,
                        y: 90,
                        transition: { duration: 0.2 },
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 310,
                        damping: 22,
                      }}
                      className="absolute z-20 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-2 border-cream-card bg-cream-card shadow-warm-sm ring-1 ring-saffron/60 transition-transform hover:scale-110 sm:h-16 sm:w-16"
                      title={`Tap to remove ${addon.name}`}
                    >
                      <Image
                        src={addon.imageUrl}
                        alt={addon.name}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </motion.div>

            {/* Pack-into-Box Animation Overlay */}
            <AnimatePresence>
              {isPacking && (
                <motion.div
                  initial={{ scale: 0.55, opacity: 0, y: 26 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={{
                    delay: 0.14,
                    type: "spring",
                    stiffness: 340,
                    damping: 24,
                  }}
                  className="absolute inset-0 z-30 flex flex-col items-center justify-center"
                >
                  <div className="flex h-36 w-40 flex-col items-center justify-center rounded-3xl border-2 border-saffron bg-charcoal text-cream shadow-plate">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-saffron text-charcoal">
                      <Check
                        className="h-5 w-5 stroke-[2.75]"
                        aria-hidden="true"
                      />
                    </span>
                    <p className="mt-2.5 text-[11px] font-bold uppercase tracking-[0.26em] text-cream">
                      Noshistan
                    </p>
                    <p className="mt-0.5 text-[10px] uppercase tracking-[0.18em] text-saffron">
                      Packed fresh
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-xs text-ink-muted">
            <SpiceIndicator level={item.spiceLevel} showLabel />
            <span>
              {selectedAddons.length === 0
                ? "Tap sides, drinks or sauces below to build your plate"
                : `${selectedAddons.length} add-on${selectedAddons.length === 1 ? "" : "s"} on your plate`}
            </span>
          </div>

          {/* Portion Selector */}
          <section className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
              01 / Choose Portion
            </h3>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              {PORTION_OPTIONS.map((option) => {
                const isActive = portion === option.id;
                const price = calculatePortionPrice(item.price, option.id);
                return (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setPortion(option.id)}
                    className={`flex min-h-[68px] flex-col items-center justify-center rounded-2xl border px-2 py-2.5 text-center transition-all ${
                      isActive
                        ? "border-charcoal bg-charcoal text-cream shadow-warm-sm"
                        : "border-border-warm bg-cream-card text-charcoal hover:border-charcoal/40"
                    }`}
                  >
                    <span className="text-sm font-semibold">{option.label}</span>
                    <span
                      className={`text-[11px] ${
                        isActive ? "text-saffron" : "text-ink-muted"
                      }`}
                    >
                      {formatPKR(price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Add-ons */}
          <section className="mt-6">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
                02 / Complete Your Plate
              </h3>
              <div className="flex gap-1 rounded-full bg-cream-soft p-1">
                {ADDON_GROUPS.map((group) => (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setActiveGroup(group)}
                    className={`min-h-[32px] rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      activeGroup === group
                        ? "bg-charcoal text-cream"
                        : "text-ink-muted hover:text-charcoal"
                    }`}
                  >
                    {group}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {groupAddons.map((addon) => {
                const isSelected = selectedAddonIds.includes(addon.id);
                return (
                  <button
                    key={addon.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => toggleAddon(addon.id)}
                    className={`flex min-h-[58px] items-center gap-3 rounded-2xl border p-2 text-left transition-all ${
                      isSelected
                        ? "border-saffron bg-saffron-soft/70 ring-1 ring-saffron"
                        : "border-border-warm bg-cream-card hover:border-charcoal/40"
                    }`}
                  >
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border-warm bg-cream">
                      <Image
                        src={addon.imageUrl}
                        alt={addon.name}
                        fill
                        sizes="44px"
                        className="object-cover"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-charcoal">
                        {addon.name}
                      </span>
                      <span className="block text-xs text-ink-muted">
                        +{formatPKR(addon.price)}
                      </span>
                    </span>
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                        isSelected
                          ? "bg-charcoal text-saffron"
                          : "bg-cream-soft text-charcoal"
                      }`}
                    >
                      {isSelected ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Kitchen Note */}
          <label className="mt-6 block">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted">
              03 / Kitchen Note (optional)
            </span>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Less spicy, extra lemon, no onions..."
              className="mt-2 block w-full rounded-2xl border border-border-warm bg-cream-card px-4 py-3 text-sm text-charcoal placeholder:text-ink-muted/70"
            />
          </label>
        </div>

        {/* Sticky Action Footer */}
        <div className="border-t border-border-warm bg-cream-card px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 rounded-full border border-border-warm bg-cream p-1">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={quantity <= 1 || isPacking}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-cream-soft disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span
                aria-live="polite"
                className="min-w-6 text-center text-sm font-bold text-charcoal"
              >
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={isPacking}
                onClick={() => setQuantity((q) => q + 1)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-cream-soft disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              disabled={isPacking}
              onClick={handleAddToBag}
              className="inline-flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-full bg-saffron px-5 text-sm font-bold text-charcoal shadow-warm-sm transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-80"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>
                {isPacking
                  ? "Packing your plate..."
                  : `Add to bag · ${formatPKR(totalPrice)}`}
              </span>
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
