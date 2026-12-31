import { getPrismaClient } from "@/lib/prisma";
import { parseOrderAddons } from "@/lib/plate-builder";
import type { OrderSummary } from "@/lib/order-types";

export async function getOrderSummary(
  orderId: string,
): Promise<OrderSummary | null> {
  const order = await getPrismaClient().order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      customerName: true,
      total: true,
      status: true,
      createdAt: true,
      table: { select: { number: true } },
      items: {
        select: {
          id: true,
          quantity: true,
          priceAtOrder: true,
          portion: true,
          addons: true,
          note: true,
          menuItem: { select: { name: true } },
        },
      },
    },
  });

  if (!order) {
    return null;
  }

  return {
    orderId: order.id,
    tableNumber: order.table.number,
    customerName: order.customerName,
    total: order.total,
    status: order.status,
    createdAt: order.createdAt.toISOString(),
    items: order.items.map((item) => ({
      id: item.id,
      name: item.menuItem.name,
      quantity: item.quantity,
      priceAtOrder: item.priceAtOrder,
      portion: item.portion,
      addons: parseOrderAddons(item.addons),
      note: item.note,
    })),
  };
}
