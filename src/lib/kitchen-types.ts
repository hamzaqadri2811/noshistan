import type { OrderStatus } from "@/generated/prisma/enums";
import type { SelectedAddon } from "@/lib/plate-builder";

export type KitchenOrder = {
  id: string;
  tableNumber: number;
  customerName: string | null;
  createdAt: string;
  total: number;
  status: Extract<OrderStatus, "NEW" | "PREPARING">;
  items: {
    id: string;
    name: string;
    quantity: number;
    portion: string | null;
    addons: SelectedAddon[];
    note: string | null;
  }[];
};
