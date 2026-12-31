import type { OrderStatus } from "@/generated/prisma/enums";

export type OrderSummary = {
  orderId: string;
  tableNumber: number;
  total: number;
  status: OrderStatus;
  items: {
    id: string;
    name: string;
    quantity: number;
    priceAtOrder: number;
  }[];
};
