"use client";

import { useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import {
  createMenuItem,
  deleteMenuItem,
  setMenuItemAvailability,
  updateMenuItem,
} from "@/app/admin/actions";
import type {
  AdminCategory,
  AdminMenuItem,
} from "@/lib/admin-types";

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
      <label className="grid gap-1 text-sm">
        Name
        <input
          required
          maxLength={120}
          value={form.name}
          onChange={(event) => onChange("name", event.target.value)}
          className="border border-black px-3 py-2 text-base"
        />
      </label>
      <label className="grid gap-1 text-sm">
        Price (Rs.)
        <input
          required
          type="number"
          min="1"
          step="1"
          value={form.price}
          onChange={(event) => onChange("price", event.target.value)}
          className="border border-black px-3 py-2 text-base"
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Description
        <textarea
          maxLength={2000}
          rows={2}
          value={form.description}
          onChange={(event) => onChange("description", event.target.value)}
          className="border border-black px-3 py-2 text-base"
        />
      </label>
      <label className="grid gap-1 text-sm sm:col-span-2">
        Category
        <select
          required
          value={form.categoryId}
          onChange={(event) => onChange("categoryId", event.target.value)}
          className="border border-black bg-white px-3 py-2 text-base"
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
    <section aria-labelledby="menu-items-heading" className="space-y-4">
      <h2 id="menu-items-heading" className="text-xl font-semibold">
        Menu items
      </h2>

      <form onSubmit={addItem} className="space-y-3 border border-black p-4">
        <h3 className="font-medium">Add new item</h3>
        <MenuItemFields
          form={newItem}
          categories={categories}
          onChange={(field, value) => updateForm(setNewItem, field, value)}
        />
        {categories.length === 0 && (
          <p className="text-sm">Add a category before adding menu items.</p>
        )}
        <button
          type="submit"
          disabled={pendingAction !== null || categories.length === 0}
          className="border border-black px-4 py-2 disabled:opacity-50"
        >
          {pendingAction === "create" ? "Adding..." : "Add item"}
        </button>
      </form>

      {error && (
        <p role="alert" className="border border-black p-3 text-sm">
          {error}
        </p>
      )}

      {items.length === 0 ? (
        <p>No menu items yet.</p>
      ) : (
        <div className="overflow-x-auto border border-black">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-black">
                <th className="p-3 font-medium">Item</th>
                <th className="p-3 font-medium">Category</th>
                <th className="p-3 font-medium">Price</th>
                <th className="p-3 font-medium">Availability</th>
                <th className="p-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) =>
                editingItemId === item.id ? (
                  <tr key={item.id} className="border-b border-gray-400">
                    <td colSpan={5} className="p-3">
                      <form
                        onSubmit={(event) => void saveItem(event, item.id)}
                        className="space-y-3"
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
                            className="border border-black px-3 py-2 disabled:opacity-50"
                          >
                            {pendingAction === item.id ? "Saving..." : "Save"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingItemId(null)}
                            className="border border-black px-3 py-2"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </td>
                  </tr>
                ) : (
                  <tr key={item.id} className="border-b border-gray-400 last:border-0">
                    <td className="max-w-xs p-3 align-top">
                      <p className="font-medium">{item.name}</p>
                      {item.description && (
                        <p className="mt-1 text-gray-700">{item.description}</p>
                      )}
                    </td>
                    <td className="p-3 align-top">{item.categoryName}</td>
                    <td className="p-3 align-top">Rs. {item.price}</td>
                    <td className="p-3 align-top">
                      <button
                        type="button"
                        aria-pressed={item.isAvailable}
                        disabled={pendingAction !== null}
                        onClick={() => void toggleAvailability(item)}
                        className="border border-black px-2 py-1 disabled:opacity-50"
                      >
                        {item.isAvailable ? "Available" : "Unavailable"}
                      </button>
                    </td>
                    <td className="p-3 align-top">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={pendingAction !== null}
                          onClick={() => startEditing(item)}
                          className="border border-black px-2 py-1 disabled:opacity-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={pendingAction !== null}
                          onClick={() => void removeItem(item)}
                          className="border border-black px-2 py-1 disabled:opacity-50"
                        >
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
      )}
    </section>
  );
}
