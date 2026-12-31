import { connection } from "next/server";
import { LandingShowcase } from "@/components/landing-showcase";
import { getPrismaClient } from "@/lib/prisma";

export async function LandingData() {
  await connection();
  const prisma = getPrismaClient();

  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    select: {
      id: true,
      name: true,
      menuItems: {
        where: { isAvailable: true },
        orderBy: [{ isFeatured: "desc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          description: true,
          price: true,
          imageUrl: true,
          isFeatured: true,
          spiceLevel: true,
        },
      },
    },
  });

  const nonEmptyCategories = categories
    .filter((category) => category.menuItems.length > 0)
    .map((category) => ({
      id: category.id,
      name: category.name,
      itemCount: category.menuItems.length,
      menuItems: category.menuItems.map((item) => ({
        ...item,
        categoryName: category.name,
      })),
    }));

  const allItems = nonEmptyCategories.flatMap((category) => category.menuItems);
  const featuredItems = allItems.filter((item) => item.isFeatured).slice(0, 3);
  const previewItems = allItems.slice(0, 6);

  return (
    <LandingShowcase
      categories={nonEmptyCategories.map(({ id, name, itemCount }) => ({
        id,
        name,
        itemCount,
      }))}
      featuredItems={featuredItems.length > 0 ? featuredItems : allItems.slice(0, 3)}
      previewItems={previewItems}
      totalDishCount={allItems.length}
    />
  );
}
