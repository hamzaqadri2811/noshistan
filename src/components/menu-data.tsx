import { connection } from "next/server";
import { MenuList } from "@/components/menu-list";
import { getPrismaClient } from "@/lib/prisma";

export async function MenuData() {
  await connection();

  const categories = await getPrismaClient().category.findMany({
    orderBy: { sortOrder: "asc" },
    include: {
      menuItems: {
        where: { isAvailable: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, price: true },
      },
    },
  });

  return <MenuList categories={categories} />;
}
