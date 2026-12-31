"use client";

import {
  createContext,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { MenuEntry } from "@/lib/menu-types";

export type CartItem = MenuEntry & {
  quantity: number;
  note?: string;
};

type CartContextValue = {
  items: CartItem[];
  totalQuantity: number;
  totalPrice: number;
  addItem: (item: MenuEntry) => void;
  incrementItem: (itemId: string) => void;
  decrementItem: (itemId: string) => void;
  removeItem: (itemId: string) => void;
  setItemNote: (itemId: string, note: string) => void;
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

function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  return (
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "description" in value &&
    typeof value.description === "string" &&
    "price" in value &&
    typeof value.price === "number" &&
    Number.isSafeInteger(value.price) &&
    value.price >= 0 &&
    "quantity" in value &&
    typeof value.quantity === "number" &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity > 0 &&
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
      if (!isCart(parsedCart)) {
        throw new Error("Saved cart data has an invalid format.");
      }
      store.items = parsedCart;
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
  const storageKey = `noshistan-cart-${tableNumber}`;
  const subscribe = (listener: () => void) =>
    subscribeToCart(storageKey, listener);
  const getSnapshot = () => getCartStore(storageKey).items;
  const getServerSnapshot = () => emptyCart;
  const items = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  function addItem(item: MenuEntry) {
    updateCart(storageKey, (currentItems) => {
      const existingItem = currentItems.find(
        (cartItem) => cartItem.id === item.id,
      );

      if (existingItem) {
        return currentItems.map((cartItem) =>
          cartItem.id === item.id
            ? { ...cartItem, quantity: cartItem.quantity + 1 }
            : cartItem,
        );
      }

      return [...currentItems, { ...item, quantity: 1 }];
    });
  }

  function incrementItem(itemId: string) {
    updateCart(storageKey, (currentItems) =>
      currentItems.map((item) =>
        item.id === itemId ? { ...item, quantity: item.quantity + 1 } : item,
      ),
    );
  }

  function decrementItem(itemId: string) {
    updateCart(storageKey, (currentItems) =>
      currentItems.flatMap((item) => {
        if (item.id !== itemId) {
          return [item];
        }
        if (item.quantity === 1) {
          return [];
        }
        return [{ ...item, quantity: item.quantity - 1 }];
      }),
    );
  }

  function removeItem(itemId: string) {
    updateCart(storageKey, (currentItems) =>
      currentItems.filter((item) => item.id !== itemId),
    );
  }

  function setItemNote(itemId: string, note: string) {
    updateCart(storageKey, (currentItems) =>
      currentItems.map((item) =>
        item.id === itemId ? { ...item, note } : item,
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
