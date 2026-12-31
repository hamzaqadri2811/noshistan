import { OrderStatus } from "@/generated/prisma/enums";
import { getKarachiDayRange } from "@/lib/karachi-day";
import { getPrismaClient } from "@/lib/prisma";
import type { AdminData } from "@/lib/admin-types";

export async function getAdminData(): Promise<AdminData> {
  const { start, end } = getKarachiDayRange(new Date());
  const prisma = getPrismaClient();
  const [categories, menuItems, tables, orderCount, paidOrders] =
    await Promise.all([
      prisma.category.findMany({
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          sortOrder: true,
          _count: { select: { menuItems: true } },
        },
      }),
      prisma.menuItem.findMany({
        orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          imageUrl: true,
          isAvailable: true,
          categoryId: true,
          category: { select: { name: true } },
        },
      }),
      prisma.table.findMany({
        orderBy: { number: "asc" },
        select: { id: true, number: true, name: true, isActive: true },
      }),
      prisma.order.count({
        where: { createdAt: { gte: start, lt: end } },
      }),
      prisma.order.findMany({
        where: {
          status: OrderStatus.PAID,
          paidAt: { gte: start, lt: end },
        },
        select: { total: true },
      }),
    ]);

  const salesTotal = paidOrders.reduce((sum, order) => sum + order.total, 0);

  return {
    summary: {
      orderCount,
      salesTotal,
      averageOrderValue:
        paidOrders.length === 0 ? 0 : salesTotal / paidOrders.length,
    },
    categories: categories.map((category) => ({
      id: category.id,
      name: category.name,
      sortOrder: category.sortOrder,
      itemCount: category._count.menuItems,
    })),
    menuItems: menuItems.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      price: item.price,
      imageUrl: item.imageUrl,
      isAvailable: item.isAvailable,
      categoryId: item.categoryId,
      categoryName: item.category.name,
    })),
    tables,
  };
}
