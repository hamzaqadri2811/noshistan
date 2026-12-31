export type PortionId = "single" | "double" | "family";

export type PortionOption = {
  id: PortionId;
  label: string;
  subtitle: string;
  multiplier: number;
};

export const PORTION_OPTIONS: readonly PortionOption[] = [
  { id: "single", label: "Single", subtitle: "For one", multiplier: 1 },
  { id: "double", label: "Double", subtitle: "Shareable", multiplier: 1.75 },
  { id: "family", label: "Family", subtitle: "Serves 3–4", multiplier: 2.6 },
];

export type AddonGroup = "Sides" | "Drinks" | "Sauces";

export type AddonItem = {
  id: string;
  name: string;
  group: AddonGroup;
  price: number;
  imageUrl: string;
  /** Default slot position on the plate circle (degrees) */
  angle: number;
};

export type SelectedAddon = {
  id: string;
  name: string;
  price: number;
  group: AddonGroup;
};

export const ADDON_CATALOG: readonly AddonItem[] = [
  {
    id: "naan",
    name: "Garlic Naan",
    group: "Sides",
    price: 140,
    imageUrl: "/images/addon-naan.jpg",
    angle: -38,
  },
  {
    id: "fries",
    name: "Masala Fries",
    group: "Sides",
    price: 260,
    imageUrl: "/images/addon-fries.jpg",
    angle: 35,
  },
  {
    id: "salad",
    name: "Kachumber Salad",
    group: "Sides",
    price: 150,
    imageUrl: "/images/addon-salad.jpg",
    angle: 145,
  },
  {
    id: "raita",
    name: "Zeera Raita",
    group: "Sides",
    price: 120,
    imageUrl: "/images/addon-raita.jpg",
    angle: -145,
  },
  {
    id: "kebab",
    name: "Seekh Kebab",
    group: "Sides",
    price: 280,
    imageUrl: "/images/addon-kebab.jpg",
    angle: -90,
  },
  {
    id: "cola",
    name: "Chilled Cola",
    group: "Drinks",
    price: 160,
    imageUrl: "/images/addon-cola.jpg",
    angle: 0,
  },
  {
    id: "mint-margarita",
    name: "Mint Margarita",
    group: "Drinks",
    price: 320,
    imageUrl: "/images/drink-mint-margarita.jpg",
    angle: 68,
  },
  {
    id: "mint-sauce",
    name: "Mint Chutney",
    group: "Sauces",
    price: 60,
    imageUrl: "/images/addon-mint-sauce.jpg",
    angle: 110,
  },
  {
    id: "imli-sauce",
    name: "Imli Chutney",
    group: "Sauces",
    price: 60,
    imageUrl: "/images/addon-imli-sauce.jpg",
    angle: -115,
  },
];

export const ADDON_GROUPS: readonly AddonGroup[] = ["Sides", "Drinks", "Sauces"];

export const CATEGORY_IMAGES: Record<string, string> = {
  Biryani: "/images/cat-biryani.jpg",
  Karahi: "/images/cat-karahi.jpg",
  BBQ: "/images/cat-bbq.jpg",
  Breads: "/images/cat-breads.jpg",
  Drinks: "/images/cat-drinks.jpg",
  Desserts: "/images/cat-desserts.jpg",
};

export function getCategoryImage(name: string): string {
  return CATEGORY_IMAGES[name] ?? "/images/hero-thali.jpg";
}

export function isCustomizableCategory(categoryName: string): boolean {
  const normalized = categoryName.trim().toLowerCase();
  return (
    normalized === "biryani" ||
    normalized === "karahi" ||
    normalized === "bbq" ||
    normalized === "desi" ||
    normalized === "burgers" ||
    normalized === "pizza"
  );
}

export function getPortionOption(id: string | undefined | null): PortionOption {
  const found = PORTION_OPTIONS.find((option) => option.id === id);
  return found ?? PORTION_OPTIONS[0];
}

export function calculatePortionPrice(basePrice: number, portionId: PortionId): number {
  const option = getPortionOption(portionId);
  if (option.id === "single") {
    return basePrice;
  }
  return Math.round((basePrice * option.multiplier) / 10) * 10;
}

export function calculatePlateUnitPrice(
  basePrice: number,
  portionId: PortionId,
  addonIds: readonly string[],
): number {
  const portionPrice = calculatePortionPrice(basePrice, portionId);
  const addonsTotal = addonIds.reduce((sum, addonId) => {
    const addon = ADDON_CATALOG.find((entry) => entry.id === addonId);
    return sum + (addon ? addon.price : 0);
  }, 0);
  return portionPrice + addonsTotal;
}

export function getAddonById(id: string): AddonItem | undefined {
  return ADDON_CATALOG.find((entry) => entry.id === id);
}

export function parseOrderAddons(value: unknown): SelectedAddon[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(
    (entry): entry is SelectedAddon =>
      typeof entry === "object" &&
      entry !== null &&
      "id" in entry &&
      typeof entry.id === "string" &&
      "name" in entry &&
      typeof entry.name === "string" &&
      "price" in entry &&
      typeof entry.price === "number" &&
      "group" in entry &&
      (entry.group === "Sides" || entry.group === "Drinks" || entry.group === "Sauces"),
  );
}

export function buildCartKey(
  menuItemId: string,
  portionId?: PortionId,
  addonIds?: readonly string[],
): string {
  const normalizedPortion = portionId ?? "single";
  const sortedAddons = [...(addonIds ?? [])].sort().join(",");
  return `${menuItemId}__${normalizedPortion}__${sortedAddons}`;
}

export function formatPKR(amount: number, decimals = false): string {
  return `Rs. ${amount.toLocaleString("en-PK", {
    minimumFractionDigits: decimals ? 2 : 0,
    maximumFractionDigits: decimals ? 2 : 0,
  })}`;
}
