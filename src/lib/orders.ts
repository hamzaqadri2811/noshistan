import { getPrismaClient } from "@/lib/prisma";
import type { OrderSummary } from "@/lib/order-types";

export async function getOrderSummary(
  orderId: string,
): Promise<OrderSummary | null> {
  const order = await getPrismaClient().order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      total: true,
      status: true,
      table: { select: { number: true } },
      items: {
        select: {
          id: true,
          quantity: true,
          priceAtOrder: true,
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
    total: order.total,
    status: order.status,
    items: order.items.map((item) => ({
      id: item.id,
      name: item.menuItem.name,
      quantity: item.quantity,
      priceAtOrder: item.priceAtOrder,
    })),
  };
}
