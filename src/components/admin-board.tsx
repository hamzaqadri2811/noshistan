"use client";

import { useState } from "react";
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

function formatRupees(amount: number, decimals = false) {
  return `Rs. ${amount.toLocaleString("en-PK", {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  })}`;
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
    <main className="mx-auto min-h-screen w-full max-w-6xl space-y-8 px-4 py-6">
      <header className="border-b border-black pb-4">
        <h1 className="text-2xl font-semibold">Noshistan Admin</h1>
      </header>

      {refreshError && (
        <p role="alert" className="border border-black p-3 text-sm">
          {refreshError}
        </p>
      )}

      <section aria-labelledby="admin-summary-heading">
        <h2 id="admin-summary-heading" className="mb-4 text-xl font-semibold">
          Today at a glance
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <article className="border border-black p-3">
            <h3 className="text-sm">Orders today</h3>
            <p className="mt-1 text-lg font-semibold">
              {data.summary.orderCount}
            </p>
          </article>
          <article className="border border-black p-3">
            <h3 className="text-sm">Sales today</h3>
            <p className="mt-1 text-lg font-semibold">
              {formatRupees(data.summary.salesTotal)}
            </p>
          </article>
          <article className="border border-black p-3">
            <h3 className="text-sm">Average order value (paid)</h3>
            <p className="mt-1 text-lg font-semibold">
              {formatRupees(data.summary.averageOrderValue, true)}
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
