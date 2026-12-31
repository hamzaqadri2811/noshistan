import type { OrderStatus } from "@/generated/prisma/enums";
import type { SelectedAddon } from "@/lib/plate-builder";

export type WaiterActiveStatus = Extract<
  OrderStatus,
  "NEW" | "PREPARING" | "READY" | "SERVED"
>;

export type WaiterOrder = {
  id: string;
  tableNumber: number;
  customerName: string | null;
  createdAt: string;
  readyAt: string | null;
  total: number;
  status: WaiterActiveStatus;
  items: {
    id: string;
    name: string;
    quantity: number;
    portion: string | null;
    addons: SelectedAddon[];
    note: string | null;
  }[];
};

export type WaiterTable = {
  id: string;
  number: number;
  name: string | null;
  isActive: boolean;
  activeOrders: WaiterOrder[];
};

export type WaiterData = {
  readyOrders: WaiterOrder[];
  tables: WaiterTable[];
};
