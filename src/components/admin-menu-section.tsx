"use client";

import Image from "next/image";
import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import {
  createMenuItem,
  deleteMenuItem,
  setMenuItemAvailability,
  updateMenuItem,
} from "@/app/admin/actions";
import { formatPKR, getCategoryImage } from "@/lib/plate-builder";
import type { AdminCategory, AdminMenuItem } from "@/lib/admin-types";

type MenuItemForm = {
  name: string;
  description: string;
  price: string;
  categoryId: string;
};

function emptyForm(categoryId = ""): MenuItemForm {
  return { name: "", description: "", price: "", categoryId };
}

function MenuItemFields({
  form,
  categories,
  onChange,
}: {
  form: MenuItemForm;
  categories: AdminCategory[];
  onChange: (field: keyof MenuItemForm, value: string) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
        Name
        <input
          required
          maxLength={120}
          value={form.name}
          onChange={(event) => onChange("name", event.target.value)}
          placeholder="Dish name"
          className="min-h-[44px] rounded-full border border-border-warm bg-cream px-4 text-sm font-normal normal-case tracking-normal text-charcoal"
        />
      </label>
      <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
        Price (Rs.)
        <input
          required
          type="number"
          min="1"
          step="1"
          value={form.price}
          onChange={(event) => onChange("price", event.target.value)}
          placeholder="750"
          className="min-h-[44px] rounded-full border border-border-warm bg-cream px-4 text-sm font-normal normal-case tracking-normal text-charcoal"
        />
      </label>
      <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted sm:col-span-2">
        Description
        <textarea
          maxLength={2000}
          rows={2}
          value={form.description}
          onChange={(event) => onChange("description", event.target.value)}
          placeholder="Short appetizing description..."
          className="rounded-2xl border border-border-warm bg-cream px-4 py-3 text-sm font-normal normal-case tracking-normal text-charcoal"
        />
      </label>
      <label className="grid gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted sm:col-span-2">
        Category
        <select
          required
          value={form.categoryId}
          onChange={(event) => onChange("categoryId", event.target.value)}
          className="min-h-[44px] rounded-full border border-border-warm bg-cream px-4 text-sm font-normal normal-case tracking-normal text-charcoal"
        >
          <option value="">Choose a category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function AdminMenuSection({
  categories,
  items,
  onChanged,
}: {
  categories: AdminCategory[];
  items: AdminMenuItem[];
  onChanged: () => Promise<void>;
}) {
  const [newItem, setNewItem] = useState(() =>
    emptyForm(categories[0]?.id ?? ""),
  );
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<MenuItemForm>(emptyForm());
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function updateForm(
    setter: Dispatch<SetStateAction<MenuItemForm>>,
    field: keyof MenuItemForm,
    value: string,
  ) {
    setter((current) => ({ ...current, [field]: value }));
  }

  async function addItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPendingAction("create");

    try {
      const result = await createMenuItem({
        ...newItem,
        price: Number(newItem.price),
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setNewItem(emptyForm(categories[0]?.id ?? ""));
      await onChanged();
    } catch (actionError) {
      console.error("Could not add admin menu item.", actionError);
      setError("Could not add this item. Please try again.");
    } finally {
      setPendingAction(null);
    }
  }

  function startEditing(item: AdminMenuItem) {
    setError(null);
    setEditingItemId(item.id);
    setEditForm({
      name: item.name,
      description: item.description,
      price: String(item.price),
      categoryId: item.categoryId,
    });
  }

  async function saveItem(event: FormEvent<HTMLFormElement>, itemId: string) {
    event.preventDefault();
    setError(null);
    setPendingAction(itemId);

    try {
      const result = await updateMenuItem(itemId, {
        ...editForm,
        price: Number(editForm.price),
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setEditingItemId(null);
      await onChanged();
    } catch (actionError) {
      console.error("Could not update admin menu item.", actionError);
      setError("Could not update this item. Please try again.");
    } finally {
      setPendingAction(null);
    }
  }

  async function toggleAvailability(item: AdminMenuItem) {
    setError(null);
    setPendingAction(item.id);

    try {
      const result = await setMenuItemAvailability(
        item.id,
        !item.isAvailable,
      );
      if (!result.success) {
        setError(result.error);
        return;
      }
      await onChanged();
    } catch (actionError) {
      console.error("Could not change menu item availability.", actionError);
      setError("Could not update item availability. Please try again.");
    } finally {
      setPendingAction(null);
    }
  }

  async function removeItem(item: AdminMenuItem) {
    if (
      !window.confirm(
        `Delete "${item.name}"? Items in order history cannot be deleted.`,
      )
    ) {
      return;
    }

    setError(null);
    setPendingAction(item.id);
    try {
      const result = await deleteMenuItem(item.id);
      if (!result.success) {
        setError(result.error);
        return;
      }
      await onChanged();
    } catch (actionError) {
      console.error("Could not delete admin menu item.", actionError);
      setError("Could not delete this item. Please try again.");
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <section aria-labelledby="menu-items-heading" className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-saffron-deep">
          02 / Menu Catalog
        </p>
        <h2
          id="menu-items-heading"
          className="mt-1 font-serif text-3xl font-semibold text-charcoal"
        >
          Menu items
        </h2>
      </div>

      <form
        onSubmit={addItem}
        className="space-y-4 rounded-3xl border border-border-warm bg-cream-card p-6 shadow-warm-sm"
      >
        <h3 className="font-serif text-xl font-semibold text-charcoal">
          Add a new dish
        </h3>
        <MenuItemFields
          form={newItem}
          categories={categories}
          onChange={(field, value) => updateForm(setNewItem, field, value)}
        />
        {categories.length === 0 && (
          <p className="text-xs text-ink-muted">
            Add a category before adding menu items.
          </p>
        )}
        <button
          type="submit"
          disabled={pendingAction !== null || categories.length === 0}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-saffron px-6 text-xs font-bold uppercase tracking-[0.14em] text-charcoal transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{pendingAction === "create" ? "Adding..." : "Add item"}</span>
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

      {items.length === 0 ? (
        <p className="text-sm text-ink-muted">No menu items yet.</p>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border-warm bg-cream-card shadow-warm-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border-warm bg-cream-soft/70 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-muted">
                  <th className="p-4">Dish</th>
                  <th className="p-4">Category</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-warm">
                {items.map((item) =>
                  editingItemId === item.id ? (
                    <tr key={item.id} className="bg-cream">
                      <td colSpan={5} className="p-5">
                        <form
                          onSubmit={(event) => void saveItem(event, item.id)}
                          className="space-y-4"
                        >
                          <MenuItemFields
                            form={editForm}
                            categories={categories}
                            onChange={(field, value) =>
                              updateForm(setEditForm, field, value)
                            }
                          />
                          <div className="flex gap-2">
                            <button
                              type="submit"
                              disabled={pendingAction === item.id}
                              className="min-h-[44px] rounded-full bg-saffron px-5 text-xs font-bold uppercase tracking-[0.14em] text-charcoal hover:bg-charcoal hover:text-cream disabled:opacity-50"
                            >
                              {pendingAction === item.id ? "Saving..." : "Save"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingItemId(null)}
                              className="min-h-[44px] rounded-full border border-border-warm px-5 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal hover:border-charcoal"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      </td>
                    </tr>
                  ) : (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-cream/60"
                    >
                      <td className="max-w-sm p-4 align-middle">
                        <div className="flex items-center gap-3.5">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full border border-border-warm bg-cream-soft">
                            <Image
                              src={
                                item.imageUrl ?? getCategoryImage(item.categoryName)
                              }
                              alt={item.name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-serif text-base font-semibold text-charcoal">
                              {item.name}
                            </p>
                            {item.description && (
                              <p className="line-clamp-1 text-xs text-ink-muted">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4 align-middle">
                        <span className="rounded-full bg-cream-soft px-3 py-1 text-xs font-semibold text-charcoal">
                          {item.categoryName}
                        </span>
                      </td>
                      <td className="p-4 align-middle font-serif text-base font-bold text-charcoal">
                        {formatPKR(item.price)}
                      </td>
                      <td className="p-4 align-middle">
                        <button
                          type="button"
                          aria-pressed={item.isAvailable}
                          disabled={pendingAction !== null}
                          onClick={() => void toggleAvailability(item)}
                          className={`min-h-[36px] rounded-full px-3.5 text-xs font-bold uppercase tracking-[0.12em] transition-colors disabled:opacity-50 ${
                            item.isAvailable
                              ? "bg-status-ready-bg text-status-ready hover:bg-status-ready hover:text-cream"
                              : "bg-cream-soft text-ink-muted hover:bg-charcoal hover:text-cream"
                          }`}
                        >
                          {item.isAvailable ? "Available" : "Hidden"}
                        </button>
                      </td>
                      <td className="p-4 align-middle text-right">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            disabled={pendingAction !== null}
                            onClick={() => startEditing(item)}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-border-warm px-3.5 text-xs font-semibold text-charcoal transition-colors hover:border-charcoal hover:bg-charcoal hover:text-cream disabled:opacity-50"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={pendingAction !== null}
                            onClick={() => void removeItem(item)}
                            className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-border-warm px-3.5 text-xs font-semibold text-status-new transition-colors hover:border-status-new hover:bg-status-new-bg disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
