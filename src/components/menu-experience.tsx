"use client";

import { useMemo, useState } from "react";
import { CartBar } from "@/components/cart-bar";
import { CartProvider, useCart } from "@/components/cart-context";
import { CartView } from "@/components/cart-view";
import { CategoryFilters } from "@/components/category-filters";
import { MenuItemCard } from "@/components/menu-item-card";
import type { MenuCategory } from "@/lib/menu-types";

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
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [search, setSearch] = useState("");
  const [isCartOpen, setIsCartOpen] = useState(false);
  const cart = useCart();

  const visibleCategories = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return categories
      .filter(
        (category) =>
          selectedCategoryId === "all" || category.id === selectedCategoryId,
      )
      .map((category) => ({
        ...category,
        menuItems: category.menuItems.filter((item) =>
          item.name.toLowerCase().includes(normalizedSearch),
        ),
      }))
      .filter((category) => category.menuItems.length > 0);
  }, [categories, search, selectedCategoryId]);

  return (
    <main className="mx-auto min-h-screen w-full max-w-3xl px-4 pb-24 pt-6">
      <header className="mb-6 border-b border-black pb-4">
        <h1 className="text-2xl font-semibold">Noshistan</h1>
        <p className="mt-1">Table {tableNumber}</p>
      </header>

      <div className="space-y-4">
        <CategoryFilters
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
        />
        <label className="block">
          <span className="sr-only">Search menu</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search menu"
            className="w-full border border-black bg-white px-3 py-3 text-black"
          />
        </label>
      </div>

      <div className="mt-6 space-y-6">
        {visibleCategories.length === 0 ? (
          <p>No menu items found.</p>
        ) : (
          visibleCategories.map((category) => (
            <section key={category.id}>
              <h2 className="mb-3 border-b border-gray-400 pb-2 text-lg font-medium">
                {category.name}
              </h2>
              <ul className="space-y-3">
                {category.menuItems.map((item) => (
                  <MenuItemCard key={item.id} item={item} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      {!isCartOpen && (
        <CartBar
          totalQuantity={cart.totalQuantity}
          totalPrice={cart.totalPrice}
          onOpen={() => setIsCartOpen(true)}
        />
      )}
      {isCartOpen && (
        <CartView
          tableNumber={tableNumber}
          onClose={() => setIsCartOpen(false)}
        />
      )}
    </main>
  );
}
