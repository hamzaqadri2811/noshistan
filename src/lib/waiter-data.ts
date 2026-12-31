import { OrderStatus } from "@/generated/prisma/enums";
import { parseOrderAddons } from "@/lib/plate-builder";
import { getPrismaClient } from "@/lib/prisma";
import type {
  WaiterActiveStatus,
  WaiterData,
  WaiterOrder,
} from "@/lib/waiter-types";

type QueriedOrder = {
  id: string;
  customerName: string | null;
  createdAt: Date;
  readyAt: Date | null;
  total: number;
  status: OrderStatus;
  table: { number: number };
  items: {
    id: string;
    quantity: number;
    portion: string | null;
    addons: unknown;
    note: string | null;
    menuItem: { name: string };
  }[];
};

const activeStatuses = [
  OrderStatus.NEW,
  OrderStatus.PREPARING,
  OrderStatus.READY,
  OrderStatus.SERVED,
];

function isWaiterActiveStatus(status: OrderStatus): status is WaiterActiveStatus {
  return activeStatuses.some((activeStatus) => activeStatus === status);
}

function toWaiterOrder(order: QueriedOrder): WaiterOrder {
  if (!isWaiterActiveStatus(order.status)) {
    throw new Error(`Unexpected waiter order status: ${order.status}`);
  }

  return {
    id: order.id,
    tableNumber: order.table.number,
    customerName: order.customerName,
    createdAt: order.createdAt.toISOString(),
    readyAt: order.readyAt?.toISOString() ?? null,
    total: order.total,
    status: order.status,
    items: order.items.map((item) => ({
      id: item.id,
      name: item.menuItem.name,
      quantity: item.quantity,
      portion: item.portion,
      addons: parseOrderAddons(item.addons),
      note: item.note,
    })),
  };
}

const orderSelect = {
  id: true,
  customerName: true,
  createdAt: true,
  readyAt: true,
  total: true,
  status: true,
  table: { select: { number: true } },
  items: {
    select: {
      id: true,
      quantity: true,
      portion: true,
      addons: true,
      note: true,
      menuItem: { select: { name: true } },
    },
  },
};

export async function getWaiterData(): Promise<WaiterData> {
  const prisma = getPrismaClient();
  const [readyOrders, tables] = await Promise.all([
    prisma.order.findMany({
      where: { status: OrderStatus.READY },
      select: orderSelect,
    }),
    prisma.table.findMany({
      orderBy: { number: "asc" },
      select: {
        id: true,
        number: true,
        name: true,
        isActive: true,
        orders: {
          where: { status: { in: activeStatuses } },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: orderSelect,
        },
      },
    }),
  ]);

  const sortedReadyOrders = readyOrders
    .map((order) => toWaiterOrder(order))
    .sort(
      (first, second) =>
        Date.parse(first.readyAt ?? first.createdAt) -
        Date.parse(second.readyAt ?? second.createdAt),
    );

  return {
    readyOrders: sortedReadyOrders,
    tables: tables.map((table) => ({
      id: table.id,
      number: table.number,
      name: table.name,
      isActive: table.isActive,
      activeOrders: table.orders.map((order) => toWaiterOrder(order)),
    })),
  };
}
