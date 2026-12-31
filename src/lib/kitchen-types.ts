import type { OrderStatus } from "@/generated/prisma/enums";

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
    note: string | null;
  }[];
};
