import { Suspense } from "react";
import { MenuTableData } from "@/components/menu-table-data";

export default function MenuPage({
  params,
}: {
  params: Promise<{ tableNumber: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-3xl px-4 py-6">
          <p>Loading menu...</p>
        </main>
      }
    >
      <MenuTableData params={params} />
    </Suspense>
  );
}
