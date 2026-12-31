"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { MenuEntry } from "@/lib/menu-types";
import {
  buildCartKey,
  calculatePlateUnitPrice,
  getPortionOption,
  type PortionId,
  type SelectedAddon,
} from "@/lib/plate-builder";

export type CartItem = {
  cartKey: string;
  id: string;
  name: string;
  description: string;
  basePrice: number;
  price: number;
  imageUrl: string | null;
  categoryName: string;
  quantity: number;
  portion?: PortionId;
  portionLabel?: string;
  addons: SelectedAddon[];
  note?: string;
};

type AddCustomizedPayload = {
  item: MenuEntry;
  portion?: PortionId;
  addons?: SelectedAddon[];
  quantity?: number;
  note?: string;
};

type CartContextValue = {
  items: CartItem[];
  totalQuantity: number;
  totalPrice: number;
  addItem: (item: MenuEntry) => void;
  addCustomizedItem: (payload: AddCustomizedPayload) => void;
  incrementItem: (cartKey: string) => void;
  decrementItem: (cartKey: string) => void;
  removeItem: (cartKey: string) => void;
  setItemNote: (cartKey: string, note: string) => void;
  clear: () => void;
};

type CartStore = {
  items: CartItem[];
  loaded: boolean;
  listeners: Set<() => void>;
};

const CartContext = createContext<CartContextValue | null>(null);
const emptyCart: CartItem[] = [];
const cartStores = new Map<string, CartStore>();

function getCartStore(storageKey: string) {
  let store = cartStores.get(storageKey);
  if (!store) {
    store = { items: emptyCart, loaded: false, listeners: new Set() };
    cartStores.set(storageKey, store);
  }
  return store;
}

function isSelectedAddon(value: unknown): value is SelectedAddon {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "price" in value &&
    typeof value.price === "number" &&
    "group" in value &&
    (value.group === "Sides" || value.group === "Drinks" || value.group === "Sauces")
  );
}

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "cartKey" in value &&
    typeof value.cartKey === "string" &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "description" in value &&
    typeof value.description === "string" &&
    "basePrice" in value &&
    typeof value.basePrice === "number" &&
    "price" in value &&
    typeof value.price === "number" &&
    Number.isSafeInteger(value.price) &&
    value.price >= 0 &&
    "quantity" in value &&
    typeof value.quantity === "number" &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity > 0 &&
    "addons" in value &&
    Array.isArray(value.addons) &&
    value.addons.every(isSelectedAddon) &&
    (!("note" in value) || typeof value.note === "string")
  );
}

function isCart(value: unknown): value is CartItem[] {
  return Array.isArray(value) && value.every(isCartItem);
}

function loadCart(storageKey: string, store: CartStore) {
  if (store.loaded) {
    return;
  }

  try {
    const savedCart = window.localStorage.getItem(storageKey);
    if (savedCart !== null) {
      const parsedCart: unknown = JSON.parse(savedCart);
      if (isCart(parsedCart)) {
        store.items = parsedCart;
      } else {
        window.localStorage.removeItem(storageKey);
      }
    }
  } catch (error) {
    console.error(`Unable to restore the cart for ${storageKey}.`, error);
  }

  store.loaded = true;
}

function subscribeToCart(storageKey: string, listener: () => void) {
  const store = getCartStore(storageKey);
  store.listeners.add(listener);
  loadCart(storageKey, store);
  listener();

  return () => {
    store.listeners.delete(listener);
  };
}

function updateCart(
  storageKey: string,
  update: (items: CartItem[]) => CartItem[],
) {
  const store = getCartStore(storageKey);
  loadCart(storageKey, store);
  store.items = update(store.items);

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(store.items));
  } catch (error) {
    console.error(`Unable to save the cart for ${storageKey}.`, error);
  }

  store.listeners.forEach((listener) => listener());
}

export function CartProvider({
  tableNumber,
  children,
}: {
  tableNumber: number;
  children: ReactNode;
}) {
  const storageKey = `noshistan-cart-v2-${tableNumber}`;
  const subscribe = (listener: () => void) =>
    subscribeToCart(storageKey, listener);
  const getSnapshot = () => getCartStore(storageKey).items;
  const getServerSnapshot = () => emptyCart;
  const items = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  function addCustomizedItem({
    item,
    portion,
    addons = [],
    quantity = 1,
    note,
  }: AddCustomizedPayload) {
    const addonIds = addons.map((addon) => addon.id);
    const cartKey = buildCartKey(item.id, portion, addonIds);
    const unitPrice = portion
      ? calculatePlateUnitPrice(item.price, portion, addonIds)
      : item.price + addons.reduce((sum, addon) => sum + addon.price, 0);
    const portionLabel = portion ? getPortionOption(portion).label : undefined;

    updateCart(storageKey, (currentItems) => {
      const existingItem = currentItems.find(
        (cartItem) => cartItem.cartKey === cartKey,
      );

      if (existingItem) {
        return currentItems.map((cartItem) =>
          cartItem.cartKey === cartKey
            ? {
                ...cartItem,
                quantity: cartItem.quantity + quantity,
                note: note?.trim() ? note.trim() : cartItem.note,
              }
            : cartItem,
        );
      }

      return [
        ...currentItems,
        {
          cartKey,
          id: item.id,
          name: item.name,
          description: item.description,
          basePrice: item.price,
          price: unitPrice,
          imageUrl: item.imageUrl,
          categoryName: item.categoryName,
          quantity,
          portion,
          portionLabel,
          addons,
          note: note?.trim() || undefined,
        },
      ];
    });
  }

  function addItem(item: MenuEntry) {
    addCustomizedItem({ item });
  }

  function incrementItem(cartKey: string) {
    updateCart(storageKey, (currentItems) =>
      currentItems.map((item) =>
        item.cartKey === cartKey
          ? { ...item, quantity: item.quantity + 1 }
          : item,
      ),
    );
  }

  function decrementItem(cartKey: string) {
    updateCart(storageKey, (currentItems) =>
      currentItems.flatMap((item) => {
        if (item.cartKey !== cartKey) {
          return [item];
        }
        if (item.quantity === 1) {
          return [];
        }
        return [{ ...item, quantity: item.quantity - 1 }];
      }),
    );
  }

  function removeItem(cartKey: string) {
    updateCart(storageKey, (currentItems) =>
      currentItems.filter((item) => item.cartKey !== cartKey),
    );
  }

  function setItemNote(cartKey: string, note: string) {
    updateCart(storageKey, (currentItems) =>
      currentItems.map((item) =>
        item.cartKey === cartKey ? { ...item, note } : item,
      ),
    );
  }

  function clear() {
    updateCart(storageKey, () => []);
  }

  const totalQuantity = items.reduce((total, item) => total + item.quantity, 0);
  const totalPrice = items.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalQuantity,
        totalPrice,
        addItem,
        addCustomizedItem,
        incrementItem,
        decrementItem,
        removeItem,
        setItemNote,
        clear,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const cart = useContext(CartContext);
  if (!cart) {
    throw new Error("useCart must be used inside CartProvider.");
  }
  return cart;
}
