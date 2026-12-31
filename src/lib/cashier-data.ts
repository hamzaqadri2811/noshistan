import { OrderStatus } from "@/generated/prisma/enums";
import { getKarachiDayRange } from "@/lib/karachi-day";
import { parseOrderAddons } from "@/lib/plate-builder";
import { getPrismaClient } from "@/lib/prisma";
import type {
  CashierData,
  CashierOrder,
  CashierOrderStatus,
} from "@/lib/cashier-types";

type QueriedOrder = {
  id: string;
  total: number;
  status: OrderStatus;
  items: {
    id: string;
    quantity: number;
    portion: string | null;
    addons: unknown;
    note: string | null;
    menuItem: { name: string };
  }[];
};

const unpaidStatuses = [OrderStatus.READY, OrderStatus.SERVED];

function toCashierOrder(order: QueriedOrder): CashierOrder {
  if (order.status !== OrderStatus.READY && order.status !== OrderStatus.SERVED) {
    throw new Error(`Unexpected cashier order status: ${order.status}`);
  }

  const status: CashierOrderStatus = order.status;
  return {
    id: order.id,
    status,
    total: order.total,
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
  total: true,
  status: true,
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

export async function getCashierData(): Promise<CashierData> {
  const { start, end } = getKarachiDayRange(new Date());
  const prisma = getPrismaClient();
  const [paidOrders, orderCount, tables] = await Promise.all([
    prisma.order.findMany({
      where: {
        status: OrderStatus.PAID,
        paidAt: { gte: start, lt: end },
      },
      select: { total: true, paymentMethod: true },
    }),
    prisma.order.count({
      where: { createdAt: { gte: start, lt: end } },
    }),
    prisma.table.findMany({
      where: { orders: { some: { status: { in: unpaidStatuses } } } },
      orderBy: { number: "asc" },
      select: {
        id: true,
        number: true,
        name: true,
        orders: {
          where: { status: { in: unpaidStatuses } },
          orderBy: [{ createdAt: "asc" }, { id: "asc" }],
          select: orderSelect,
        },
      },
    }),
  ]);

  return {
    summary: {
      salesTotal: paidOrders.reduce((sum, order) => sum + order.total, 0),
      orderCount,
      cashTotal: paidOrders.reduce(
        (sum, order) =>
          order.paymentMethod === "CASH" ? sum + order.total : sum,
        0,
      ),
      cardTotal: paidOrders.reduce(
        (sum, order) =>
          order.paymentMethod === "CARD" ? sum + order.total : sum,
        0,
      ),
    },
    tables: tables.map((table) => ({
      id: table.id,
      number: table.number,
      name: table.name,
      orders: table.orders.map((order) => toCashierOrder(order)),
    })),
  };
}
