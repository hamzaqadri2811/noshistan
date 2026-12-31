"use client";

import Image from "next/image";
import { useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createCategory,
  deleteCategory,
  renameCategory,
} from "@/app/admin/actions";
import { getCategoryImage } from "@/lib/plate-builder";
import type { AdminCategory } from "@/lib/admin-types";

export function AdminCategoriesSection({
  categories,
  onChanged,
}: {
  categories: AdminCategory[];
  onChanged: () => Promise<void>;
}) {
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPendingId("create");

    try {
      const result = await createCategory(newName);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setNewName("");
      await onChanged();
    } catch (actionError) {
      console.error("Could not add admin category.", actionError);
      setError("Could not add this category. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  function startEditing(category: AdminCategory) {
    setError(null);
    setEditingId(category.id);
    setEditName(category.name);
  }

  async function saveCategory(
    event: FormEvent<HTMLFormElement>,
    categoryId: string,
  ) {
    event.preventDefault();
    setError(null);
    setPendingId(categoryId);

    try {
      const result = await renameCategory(categoryId, editName);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setEditingId(null);
      await onChanged();
    } catch (actionError) {
      console.error("Could not rename admin category.", actionError);
      setError("Could not rename this category. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  async function removeCategory(category: AdminCategory) {
    if (
      !window.confirm(
        `Delete category "${category.name}"? Categories with menu items cannot be deleted.`,
      )
    ) {
      return;
    }

    setError(null);
    setPendingId(category.id);
    try {
      const result = await deleteCategory(category.id);
      if (!result.success) {
        setError(result.error);
        return;
      }
      await onChanged();
    } catch (actionError) {
      console.error("Could not delete admin category.", actionError);
      setError("Could not delete this category. Please try again.");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <section aria-labelledby="categories-heading" className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-saffron-deep">
          03 / Sections
        </p>
        <h2
          id="categories-heading"
          className="mt-1 font-serif text-3xl font-semibold text-charcoal"
        >
          Categories
        </h2>
      </div>

      <form onSubmit={addCategory} className="flex flex-wrap gap-3">
        <label className="sr-only" htmlFor="new-category-name">
          New category name
        </label>
        <input
          id="new-category-name"
          required
          maxLength={120}
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          placeholder="New category name"
          className="min-h-[48px] min-w-[200px] flex-1 rounded-full border border-border-warm bg-cream-card px-5 text-sm text-charcoal shadow-warm-sm"
        />
        <button
          type="submit"
          disabled={pendingId !== null}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-charcoal px-6 text-xs font-bold uppercase tracking-[0.14em] text-cream transition-colors hover:bg-saffron hover:text-charcoal disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{pendingId === "create" ? "Adding..." : "Add category"}</span>
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="rounded-2xl bg-status-new-bg px-4 py-3 text-sm font-medium text-status-new"
        >
          {error}
        </p>
      )}

      {categories.length === 0 ? (
        <p className="text-sm text-ink-muted">No categories yet.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((category) => (
            <li
              key={category.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-border-warm bg-cream-card p-4 shadow-warm-sm"
            >
              {editingId === category.id ? (
                <form
                  onSubmit={(event) => void saveCategory(event, category.id)}
                  className="flex w-full flex-col gap-2"
                >
                  <label className="sr-only" htmlFor={`category-${category.id}`}>
                    Category name
                  </label>
                  <input
                    id={`category-${category.id}`}
                    required
                    maxLength={120}
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    className="min-h-[44px] w-full rounded-full border border-border-warm bg-cream px-4 text-sm text-charcoal"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={pendingId === category.id}
                      className="min-h-[40px] flex-1 rounded-full bg-saffron px-4 text-xs font-bold uppercase tracking-[0.14em] text-charcoal disabled:opacity-50"
                    >
                      {pendingId === category.id ? "Saving..." : "Save"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="min-h-[40px] rounded-full border border-border-warm px-4 text-xs font-semibold text-charcoal"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 overflow-hidden rounded-full border border-border-warm">
                      <Image
                        src={getCategoryImage(category.name)}
                        alt={category.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div>
                      <p className="font-serif text-lg font-semibold text-charcoal">
                        {category.name}
                      </p>
                      <p className="text-xs text-ink-muted">
                        {category.itemCount} item
                        {category.itemCount === 1 ? "" : "s"}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      aria-label={`Rename ${category.name}`}
                      disabled={pendingId !== null}
                      onClick={() => startEditing(category)}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-border-warm text-charcoal transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${category.name}`}
                      disabled={pendingId !== null}
                      onClick={() => void removeCategory(category)}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-border-warm text-status-new transition-colors hover:bg-status-new-bg disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
