import { OrderStatus } from "@/generated/prisma/enums";
import { getPrismaClient } from "@/lib/prisma";
import type { KitchenOrder } from "@/lib/kitchen-types";

function getTodayInKarachiRange(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const start = new Date(
    `${values.year}-${values.month}-${values.day}T00:00:00+05:00`,
  );

  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export async function getTodayKitchenOrders(): Promise<KitchenOrder[]> {
  const { start, end } = getTodayInKarachiRange(new Date());
  const orders = await getPrismaClient().order.findMany({
    where: {
      createdAt: { gte: start, lt: end },
      status: { in: [OrderStatus.NEW, OrderStatus.PREPARING] },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      customerName: true,
      createdAt: true,
      total: true,
      status: true,
      table: { select: { number: true } },
      items: {
        select: {
          id: true,
          quantity: true,
          note: true,
          menuItem: { select: { name: true } },
        },
      },
    },
  });

  return orders.map((order) => {
    if (
      order.status !== OrderStatus.NEW &&
      order.status !== OrderStatus.PREPARING
    ) {
      throw new Error(`Unexpected kitchen order status: ${order.status}`);
    }

    return {
      id: order.id,
      tableNumber: order.table.number,
      customerName: order.customerName,
      createdAt: order.createdAt.toISOString(),
      total: order.total,
      status: order.status,
      items: order.items.map((item) => ({
        id: item.id,
        name: item.menuItem.name,
        quantity: item.quantity,
        note: item.note,
      })),
    };
  });
}
