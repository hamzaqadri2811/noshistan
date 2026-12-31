"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { getCategoryImage } from "@/lib/plate-builder";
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
  const filters = [
    { id: "all", name: "All", image: "/images/hero-thali.jpg" },
    ...categories.map((category) => ({
      id: category.id,
      name: category.name,
      image: getCategoryImage(category.name),
    })),
  ];

  return (
    <nav
      aria-label="Menu categories"
      className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 py-1 sm:mx-0 sm:px-0"
    >
      {filters.map((category) => {
        const isSelected = selectedCategoryId === category.id;
        return (
          <button
            key={category.id}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelectCategory(category.id)}
            className={`relative flex shrink-0 items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-semibold transition-colors min-h-[48px] ${
              isSelected
                ? "text-cream"
                : "border border-border-warm bg-cream-card text-charcoal hover:border-charcoal/40"
            }`}
          >
            {isSelected && (
              <motion.span
                layoutId="activeCategoryPill"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-charcoal shadow-warm-sm"
                aria-hidden="true"
              />
            )}
            <span
              className={`relative z-10 h-9 w-9 overflow-hidden rounded-full border ${
                isSelected ? "border-saffron" : "border-cream-soft"
              }`}
            >
              <Image
                src={category.image}
                alt={category.name}
                fill
                sizes="36px"
                className="object-cover"
              />
            </span>
            <span className="relative z-10 whitespace-nowrap">{category.name}</span>
          </button>
        );
      })}
    </nav>
  );
}
