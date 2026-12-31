import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, QrCode } from "lucide-react";
import { BrandWordmark } from "@/components/brand-wordmark";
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
    return <UnavailableTable tableNumber={tableNumber} />;
  }

  const prisma = getPrismaClient();
  const table = await prisma.table.findUnique({
    where: { number },
    select: { isActive: true },
  });

  if (!table?.isActive) {
    return <UnavailableTable tableNumber={tableNumber} />;
  }

  const rawCategories = await prisma.category.findMany({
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

  const categories = rawCategories
    .filter((category) => category.menuItems.length > 0)
    .map((category) => ({
      id: category.id,
      name: category.name,
      menuItems: category.menuItems.map((item) => ({
        ...item,
        categoryName: category.name,
      })),
    }));

  return <MenuExperience tableNumber={number} categories={categories} />;
}

function UnavailableTable({ tableNumber }: { tableNumber: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-16 text-center">
      <BrandWordmark href="/" size="lg" />
      <div className="mt-10 w-full max-w-md rounded-3xl border border-border-warm bg-cream-card p-8 shadow-warm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-saffron-soft text-saffron-deep">
          <QrCode className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-6 font-serif text-3xl font-semibold tracking-tight text-charcoal">
          Table {tableNumber} isn&apos;t active right now.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-muted">
          Please ask your server for a fresh QR code or head to our live demo
          table to explore the menu.
        </p>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/menu/1"
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-saffron px-6 text-sm font-semibold text-charcoal transition-colors hover:bg-saffron-deep hover:text-cream"
          >
            Open Table 1 Menu
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-charcoal px-6 text-sm font-medium text-charcoal transition-colors hover:bg-charcoal hover:text-cream"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
