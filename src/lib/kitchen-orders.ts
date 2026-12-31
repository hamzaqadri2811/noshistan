import { OrderStatus } from "@/generated/prisma/enums";
import { getKarachiDayRange } from "@/lib/karachi-day";
import { parseOrderAddons } from "@/lib/plate-builder";
import { getPrismaClient } from "@/lib/prisma";
import type { KitchenOrder } from "@/lib/kitchen-types";

export async function getTodayKitchenOrders(): Promise<KitchenOrder[]> {
  const { start, end } = getKarachiDayRange(new Date());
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
          portion: true,
          addons: true,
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
        portion: item.portion,
        addons: parseOrderAddons(item.addons),
        note: item.note,
      })),
    };
  });
}
