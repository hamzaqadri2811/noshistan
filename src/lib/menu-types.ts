export type MenuEntry = {
  id: string;
  name: string;
  description: string;
  price: number;
};

export type MenuCategory = {
  id: string;
  name: string;
  menuItems: MenuEntry[];
};
