"use client";

import { useState, type FormEvent } from "react";
import {
  createCategory,
  deleteCategory,
  renameCategory,
} from "@/app/admin/actions";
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
    <section aria-labelledby="categories-heading" className="space-y-4">
      <h2 id="categories-heading" className="text-xl font-semibold">
        Categories
      </h2>

      <form onSubmit={addCategory} className="flex flex-wrap gap-2">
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
          className="min-w-0 flex-1 border border-black px-3 py-2"
        />
        <button
          type="submit"
          disabled={pendingId !== null}
          className="border border-black px-4 py-2 disabled:opacity-50"
        >
          {pendingId === "create" ? "Adding..." : "Add category"}
        </button>
      </form>

      {error && (
        <p role="alert" className="border border-black p-3 text-sm">
          {error}
        </p>
      )}

      {categories.length === 0 ? (
        <p>No categories yet.</p>
      ) : (
        <ul className="divide-y divide-gray-400 border-y border-black">
          {categories.map((category) => (
            <li
              key={category.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              {editingId === category.id ? (
                <form
                  onSubmit={(event) => void saveCategory(event, category.id)}
                  className="flex min-w-0 flex-1 flex-wrap gap-2"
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
                    className="min-w-0 flex-1 border border-black px-3 py-2"
                  />
                  <button
                    type="submit"
                    disabled={pendingId === category.id}
                    className="border border-black px-3 py-2 disabled:opacity-50"
                  >
                    {pendingId === category.id ? "Saving..." : "Save"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="border border-black px-3 py-2"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <div>
                    <p className="font-medium">{category.name}</p>
                    <p className="text-sm">{category.itemCount} menu items</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={pendingId !== null}
                      onClick={() => startEditing(category)}
                      className="border border-black px-3 py-2 disabled:opacity-50"
                    >
                      Rename
                    </button>
                    <button
                      type="button"
                      disabled={pendingId !== null}
                      onClick={() => void removeCategory(category)}
                      className="border border-black px-3 py-2 disabled:opacity-50"
                    >
                      Delete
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
