"use client";

import type { MenuCategory } from "@/lib/menu-types";

type CategoryFiltersProps = {
  categories: Pick<MenuCategory, "id" | "name">[];
  selectedCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
};

export function CategoryFilters({
  categories,
  selectedCategoryId,
  onSelectCategory,
}: CategoryFiltersProps) {
  const filters = [{ id: "all", name: "All" }, ...categories];

  return (
    <nav
      aria-label="Menu categories"
      className="flex gap-2 overflow-x-auto pb-1"
    >
      {filters.map((category) => {
        const isSelected = selectedCategoryId === category.id;
        return (
          <button
            key={category.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectCategory(category.id)}
            className={`shrink-0 rounded border px-4 py-2 text-sm ${
              isSelected ? "border-black" : "border-gray-400"
            }`}
          >
            {category.name}
          </button>
        );
      })}
    </nav>
  );
}
