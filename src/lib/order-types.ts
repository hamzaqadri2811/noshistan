import type { OrderStatus } from "@/generated/prisma/enums";
import type { SelectedAddon } from "@/lib/plate-builder";

export type OrderItemSummary = {
  id: string;
  name: string;
  quantity: number;
  priceAtOrder: number;
  portion: string | null;
  addons: SelectedAddon[];
  note: string | null;
};

export type OrderSummary = {
  orderId: string;
  tableNumber: number;
  customerName: string | null;
  total: number;
  status: OrderStatus;
  createdAt: string;
  items: OrderItemSummary[];
};
