export type AdminCategory = {
  id: string;
  name: string;
  sortOrder: number;
  itemCount: number;
};

export type AdminMenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  categoryId: string;
  categoryName: string;
};

export type AdminTable = {
  id: string;
  number: number;
  name: string | null;
  isActive: boolean;
};

export type AdminData = {
  summary: {
    orderCount: number;
    salesTotal: number;
    averageOrderValue: number;
  };
  categories: AdminCategory[];
  menuItems: AdminMenuItem[];
  tables: AdminTable[];
};
