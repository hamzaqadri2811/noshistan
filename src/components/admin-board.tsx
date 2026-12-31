"use client";

import { useState } from "react";
import { AnimatedCounter } from "@/components/animated-counter";
import { AdminCategoriesSection } from "@/components/admin-categories-section";
import { AdminMenuSection } from "@/components/admin-menu-section";
import { AdminTablesSection } from "@/components/admin-tables-section";
import type {
  AdminCategory,
  AdminData,
  AdminMenuItem,
  AdminTable,
} from "@/lib/admin-types";

function isAdminData(value: unknown): value is AdminData {
  if (
    typeof value !== "object" ||
    value === null ||
    !("summary" in value) ||
    typeof value.summary !== "object" ||
    value.summary === null ||
    !("orderCount" in value.summary) ||
    typeof value.summary.orderCount !== "number" ||
    !("salesTotal" in value.summary) ||
    typeof value.summary.salesTotal !== "number" ||
    !("averageOrderValue" in value.summary) ||
    typeof value.summary.averageOrderValue !== "number" ||
    !("categories" in value) ||
    !Array.isArray(value.categories) ||
    !("menuItems" in value) ||
    !Array.isArray(value.menuItems) ||
    !("tables" in value) ||
    !Array.isArray(value.tables)
  ) {
    return false;
  }

  const isCategory = (category: unknown): category is AdminCategory =>
    typeof category === "object" &&
    category !== null &&
    "id" in category &&
    typeof category.id === "string" &&
    "name" in category &&
    typeof category.name === "string" &&
    "sortOrder" in category &&
    typeof category.sortOrder === "number" &&
    "itemCount" in category &&
    typeof category.itemCount === "number";
  const isMenuItem = (item: unknown): item is AdminMenuItem =>
    typeof item === "object" &&
    item !== null &&
    "id" in item &&
    typeof item.id === "string" &&
    "name" in item &&
    typeof item.name === "string" &&
    "description" in item &&
    typeof item.description === "string" &&
    "price" in item &&
    typeof item.price === "number" &&
    "imageUrl" in item &&
    (typeof item.imageUrl === "string" || item.imageUrl === null) &&
    "isAvailable" in item &&
    typeof item.isAvailable === "boolean" &&
    "categoryId" in item &&
    typeof item.categoryId === "string" &&
    "categoryName" in item &&
    typeof item.categoryName === "string";
  const isTable = (table: unknown): table is AdminTable =>
    typeof table === "object" &&
    table !== null &&
    "id" in table &&
    typeof table.id === "string" &&
    "number" in table &&
    typeof table.number === "number" &&
    "name" in table &&
    (typeof table.name === "string" || table.name === null) &&
    "isActive" in table &&
    typeof table.isActive === "boolean";

  return (
    value.categories.every(isCategory) &&
    value.menuItems.every(isMenuItem) &&
    value.tables.every(isTable)
  );
}

async function fetchAdminData(): Promise<AdminData> {
  const response = await fetch("/api/admin/data", { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Admin refresh failed with HTTP ${response.status}.`);
  }

  const result: unknown = await response.json();
  if (!isAdminData(result)) {
    throw new Error("The server returned invalid admin data.");
  }
  return result;
}

export function AdminBoard({ initialData }: { initialData: AdminData }) {
  const [data, setData] = useState(initialData);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  async function refreshData() {
    try {
      setData(await fetchAdminData());
      setRefreshError(null);
    } catch (error) {
      console.error("Could not refresh admin data.", error);
      setRefreshError(
        "The change was saved, but the admin screen could not refresh. Reload to see the latest data.",
      );
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl space-y-12 px-4 py-6 sm:px-6 sm:py-8">
      <header className="border-b border-border-warm pb-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-saffron-deep">
          Operations Control · {data.menuItems.length} Dishes ·{" "}
          {data.tables.length} Tables
        </p>
        <h1 className="mt-1 font-serif text-4xl font-semibold tracking-tight text-charcoal sm:text-5xl">
          Admin <em className="italic font-medium text-saffron">Studio.</em>
        </h1>
      </header>

      {refreshError && (
        <p role="alert" className="rounded-2xl bg-saffron-soft px-4 py-3 text-sm text-charcoal">
          {refreshError}
        </p>
      )}

      {/* Stat Cards */}
      <section aria-labelledby="admin-summary-heading">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-saffron-deep">
          01 / Today at a glance
        </p>
        <h2 id="admin-summary-heading" className="sr-only">
          Today at a glance
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <article className="rounded-3xl bg-charcoal p-6 text-cream shadow-warm">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-saffron">
              Sales Today
            </h3>
            <p className="mt-2 font-serif text-4xl font-bold sm:text-5xl">
              <AnimatedCounter value={data.summary.salesTotal} prefix="Rs. " />
            </p>
          </article>
          <article className="rounded-3xl border border-border-warm bg-cream-card p-6 shadow-warm-sm">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Orders Today
            </h3>
            <p className="mt-2 font-serif text-4xl font-bold text-charcoal sm:text-5xl">
              <AnimatedCounter value={data.summary.orderCount} />
            </p>
          </article>
          <article className="rounded-3xl border border-border-warm bg-cream-card p-6 shadow-warm-sm">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
              Avg Order (Paid)
            </h3>
            <p className="mt-2 font-serif text-4xl font-bold text-charcoal sm:text-5xl">
              <AnimatedCounter
                value={data.summary.averageOrderValue}
                prefix="Rs. "
                decimals={0}
              />
            </p>
          </article>
        </div>
      </section>

      <AdminMenuSection
        categories={data.categories}
        items={data.menuItems}
        onChanged={refreshData}
      />
      <AdminCategoriesSection
        categories={data.categories}
        onChanged={refreshData}
      />
      <AdminTablesSection tables={data.tables} onChanged={refreshData} />
    </main>
  );
}
