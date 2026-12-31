"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Check,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { BrandWordmark } from "@/components/brand-wordmark";
import { CartBar } from "@/components/cart-bar";
import { CartProvider, useCart } from "@/components/cart-context";
import { CartView } from "@/components/cart-view";
import { CategoryFilters } from "@/components/category-filters";
import { MenuItemCard } from "@/components/menu-item-card";
import { PlateBuilderSheet } from "@/components/plate-builder-sheet";
import { SpiceIndicator } from "@/components/spice-indicator";
import type { MenuCategory, MenuEntry } from "@/lib/menu-types";
import {
  formatPKR,
  getCategoryImage,
  type PortionId,
  type SelectedAddon,
} from "@/lib/plate-builder";

type MenuExperienceProps = {
  tableNumber: number;
  categories: MenuCategory[];
};

export function MenuExperience({
  tableNumber,
  categories,
}: MenuExperienceProps) {
  return (
    <CartProvider key={tableNumber} tableNumber={tableNumber}>
      <MenuScreen tableNumber={tableNumber} categories={categories} />
    </CartProvider>
  );
}

function MenuScreen({ tableNumber, categories }: MenuExperienceProps) {
  const searchParams = useSearchParams();
  const [selectedCategoryId, setSelectedCategoryId] = useState(() => {
    const requestedCat = searchParams.get("category")?.toLowerCase();
    if (!requestedCat) {
      return "all";
    }
    const found = categories.find(
      (cat) => cat.name.toLowerCase() === requestedCat,
    );
    return found ? found.id : "all";
  });
  const [search, setSearch] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [builderItem, setBuilderItem] = useState<MenuEntry | null>(() => {
    const dishId = searchParams.get("dish");
    if (!dishId) {
      return null;
    }
    const allItems = categories.flatMap((category) => category.menuItems);
    return allItems.find((item) => item.id === dishId) ?? null;
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const cart = useCart();

  function showToast(message: string) {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? null : current));
    }, 2400);
  }

  const featuredItem = useMemo(() => {
    for (const category of categories) {
      const found = category.menuItems.find((item) => item.isFeatured);
      if (found) {
        return found;
      }
    }
    return categories[0]?.menuItems[0] ?? null;
  }, [categories]);

  const visibleCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return categories
      .filter(
        (category) =>
          selectedCategoryId === "all" || category.id === selectedCategoryId,
      )
      .map((category) => ({
        ...category,
        menuItems: category.menuItems.filter(
          (item) =>
            item.name.toLowerCase().includes(normalizedSearch) ||
            item.description.toLowerCase().includes(normalizedSearch) ||
            category.name.toLowerCase().includes(normalizedSearch),
        ),
      }))
      .filter((category) => category.menuItems.length > 0);
  }, [categories, search, selectedCategoryId]);

  function handleConfirmPlate(payload: {
    item: MenuEntry;
    portion: PortionId;
    addons: SelectedAddon[];
    quantity: number;
    note: string;
  }) {
    cart.addCustomizedItem(payload);
    setBuilderItem(null);
    showToast("Added to your bag");
  }

  function handleQuickAdd(item: MenuEntry) {
    cart.addItem(item);
    showToast("Added to your bag");
  }

  return (
    <div className="min-h-screen bg-cream-grain pb-32">
      {/* Top Bar */}
      <header className="border-b border-border-warm bg-cream/95">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandWordmark href="/" size="sm" />
          <span className="inline-flex min-h-[36px] items-center rounded-full bg-saffron px-4 text-xs font-bold uppercase tracking-[0.16em] text-charcoal shadow-warm-sm">
            Table {tableNumber}
          </span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pt-6 sm:px-6 sm:pt-8">
        {/* Editorial Heading */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-saffron-deep">
            Fresh from the kitchen
          </p>
          <h1 className="mt-1.5 font-serif text-[clamp(2.2rem,7vw,3.8rem)] font-semibold leading-[1.0] tracking-[-0.025em] text-charcoal">
            Pick your{" "}
            <em className="italic font-medium text-saffron">plate.</em>
          </h1>
        </motion.div>

        {/* Search Input */}
        <div className="relative mt-5">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <label className="block">
            <span className="sr-only">Search menu</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search biryani, karahi, seekh kebab..."
              className="min-h-[48px] w-full rounded-full border border-border-warm bg-cream-card pl-11 pr-11 text-sm text-charcoal shadow-warm-sm placeholder:text-ink-muted/75"
            />
          </label>
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full text-ink-muted hover:bg-cream-soft hover:text-charcoal"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Category Circular Image Chips */}
        <div className="mt-5">
          <CategoryFilters
            categories={categories}
            selectedCategoryId={selectedCategoryId}
            onSelectCategory={setSelectedCategoryId}
          />
        </div>

        {/* Featured Editorial Card (All + no search) */}
        {selectedCategoryId === "all" && !search.trim() && featuredItem && (
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            aria-label="Featured dish"
            className="mt-6 overflow-hidden rounded-3xl bg-charcoal-grain p-5 text-cream shadow-warm sm:p-7"
          >
            <div className="grid items-center gap-6 sm:grid-cols-12">
              <div className="order-2 sm:order-1 sm:col-span-7">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-saffron">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Chef&apos;s Pick
                </p>
                <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                  {featuredItem.name}
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-cream/70">
                  {featuredItem.description}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-4">
                  <span className="font-serif text-2xl font-bold text-saffron">
                    {formatPKR(featuredItem.price)}
                  </span>
                  <SpiceIndicator level={featuredItem.spiceLevel} />
                  <button
                    type="button"
                    onClick={() => setBuilderItem(featuredItem)}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-saffron px-5 text-xs font-bold uppercase tracking-[0.14em] text-charcoal transition-colors hover:bg-cream"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    Build plate
                  </button>
                </div>
              </div>
              <div className="order-1 mx-auto sm:order-2 sm:col-span-5">
                <button
                  type="button"
                  onClick={() => setBuilderItem(featuredItem)}
                  className="relative block h-44 w-44 overflow-hidden rounded-full border-4 border-cream-card shadow-plate transition-transform duration-300 hover:scale-105 sm:h-52 sm:w-52"
                >
                  <Image
                    src={
                      featuredItem.imageUrl ??
                      getCategoryImage(featuredItem.categoryName)
                    }
                    alt={featuredItem.name}
                    fill
                    priority
                    sizes="208px"
                    className="object-cover"
                  />
                </button>
              </div>
            </div>
          </motion.section>
        )}

        {/* Menu Sections */}
        <div className="mt-8 space-y-10">
          {visibleCategories.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border-warm bg-cream-card px-6 py-14 text-center">
              <p className="font-serif text-2xl font-semibold text-charcoal">
                No dishes matched &ldquo;{search}&rdquo;
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                Try another keyword or explore all categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSelectedCategoryId("all");
                }}
                className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-charcoal px-6 text-xs font-semibold uppercase tracking-[0.14em] text-cream hover:bg-saffron hover:text-charcoal"
              >
                Show full menu
              </button>
            </div>
          ) : (
            visibleCategories.map((category, sectionIndex) => (
              <section key={category.id}>
                <div className="mb-4 flex items-baseline justify-between border-b border-border-warm pb-2.5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-saffron-deep">
                      0{sectionIndex + 1} / {category.menuItems.length} item
                      {category.menuItems.length === 1 ? "" : "s"}
                    </p>
                    <h2 className="font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
                      {category.name}
                    </h2>
                  </div>
                </div>
                <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                  {category.menuItems.map((item) => (
                    <MenuItemCard
                      key={item.id}
                      item={item}
                      onCustomize={setBuilderItem}
                      onQuickAdd={handleQuickAdd}
                    />
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      </main>

      {/* Plate Builder Bottom Sheet */}
      <PlateBuilderSheet
        item={builderItem}
        onClose={() => setBuilderItem(null)}
        onConfirm={handleConfirmPlate}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.94 }}
            role="status"
            aria-live="polite"
            className="fixed left-1/2 top-5 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-charcoal px-5 py-3 text-sm font-semibold text-cream shadow-plate"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-saffron text-charcoal">
              <Check className="h-3.5 w-3.5 stroke-[2.75]" aria-hidden="true" />
            </span>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Cart Bar */}
      {!isCartOpen && (
        <CartBar
          totalQuantity={cart.totalQuantity}
          totalPrice={cart.totalPrice}
          onOpen={() => setIsCartOpen(true)}
        />
      )}

      {/* Bottom Sheet Cart */}
      <AnimatePresence>
        {isCartOpen && (
          <CartView
            tableNumber={tableNumber}
            onClose={() => setIsCartOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
