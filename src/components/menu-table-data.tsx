import { connection } from "next/server";
import { MenuExperience } from "@/components/menu-experience";
import { getPrismaClient } from "@/lib/prisma";

export async function MenuTableData({
  params,
}: {
  params: Promise<{ tableNumber: string }>;
}) {
  await connection();
  const { tableNumber } = await params;
  const number = Number(tableNumber);

  if (
    !/^\d+$/.test(tableNumber) ||
    !Number.isSafeInteger(number) ||
    number < 1
  ) {
    return <UnavailableTable />;
  }

  const prisma = getPrismaClient();
  const table = await prisma.table.findUnique({
    where: { number },
    select: { isActive: true },
  });

  if (!table?.isActive) {
    return <UnavailableTable />;
  }

  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      menuItems: {
        where: { isAvailable: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, description: true, price: true },
      },
    },
  });

  return <MenuExperience tableNumber={number} categories={categories} />;
}

function UnavailableTable() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-6">
      <p>This table is not available</p>
    </main>
  );
}
