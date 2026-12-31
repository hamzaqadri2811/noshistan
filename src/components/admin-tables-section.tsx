"use client";

import { useState } from "react";
import { createTable, setTableActive } from "@/app/admin/actions";
import type { AdminTable } from "@/lib/admin-types";

export function AdminTablesSection({
  tables,
  onChanged,
}: {
  tables: AdminTable[];
  onChanged: () => Promise<void>;
}) {
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [copiedTableId, setCopiedTableId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const nextNumber = tables.reduce(
    (maximum, table) => Math.max(maximum, table.number),
    0,
  ) + 1;

  async function addTable() {
    setError(null);
    setPendingId("create");
    try {
      const result = await createTable();
      if (!result.success) {
        setError(result.error);
        return;
      }
      await onChanged();
    } catch (actionError) {
      console.error("Could not create admin table.", actionError);
      setError("Could not create the next table. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  async function toggleActive(table: AdminTable) {
    setError(null);
    setPendingId(table.id);
    try {
      const result = await setTableActive(table.id, !table.isActive);
      if (!result.success) {
        setError(result.error);
        return;
      }
      await onChanged();
    } catch (actionError) {
      console.error("Could not change admin table status.", actionError);
      setError("Could not update this table. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  async function copyTableLink(table: AdminTable) {
    const path = `/menu/${table.number}`;
    const url = `${window.location.origin}${path}`;
    setError(null);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedTableId(table.id);
    } catch (copyError) {
      console.error("Could not copy customer table link.", copyError);
      setError(`Could not copy the link. Copy it manually: ${url}`);
    }
  }

  return (
    <section aria-labelledby="tables-heading" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="tables-heading" className="text-xl font-semibold">
          Tables
        </h2>
        <button
          type="button"
          disabled={pendingId !== null}
          onClick={() => void addTable()}
          className="border border-black px-4 py-2 disabled:opacity-50"
        >
          {pendingId === "create" ? "Adding..." : `Add table #${nextNumber}`}
        </button>
      </div>

      {error && (
        <p role="alert" className="border border-black p-3 text-sm">
          {error}
        </p>
      )}

      {tables.length === 0 ? (
        <p>No tables yet.</p>
      ) : (
        <ul className="divide-y divide-gray-400 border-y border-black">
          {tables.map((table) => {
            const path = `/menu/${table.number}`;
            return (
              <li
                key={table.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <h3 className="text-xl font-semibold">Table {table.number}</h3>
                  <p className="mt-1 text-sm">
                    <a href={path} className="underline">
                      {path}
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span>{table.isActive ? "Active" : "Inactive"}</span>
                  <button
                    type="button"
                    aria-pressed={table.isActive}
                    disabled={pendingId !== null}
                    onClick={() => void toggleActive(table)}
                    className="border border-black px-3 py-2 disabled:opacity-50"
                  >
                    {pendingId === table.id
                      ? "Updating..."
                      : table.isActive
                        ? "Deactivate"
                        : "Activate"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void copyTableLink(table)}
                    className="border border-black px-3 py-2"
                  >
                    {copiedTableId === table.id ? "Copied" : "Copy link"}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
