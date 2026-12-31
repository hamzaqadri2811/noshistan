export type MenuEntry = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  isFeatured: boolean;
  spiceLevel: number;
  categoryName: string;
};

export type MenuCategory = {
  id: string;
  name: string;
  menuItems: MenuEntry[];
};
