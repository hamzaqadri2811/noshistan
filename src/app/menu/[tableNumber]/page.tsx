import { Suspense } from "react";
import { MenuTableData } from "@/components/menu-table-data";

export default function MenuPage({
  params,
}: {
  params: Promise<{ tableNumber: string }>;
}) {
  return (
    <Suspense fallback={<MenuLoading />}>
      <MenuTableData params={params} />
    </Suspense>
  );
}

function MenuLoading() {
  return (
    <div className="min-h-screen bg-cream-grain">
      <div className="h-16 border-b border-border-warm bg-cream" />
      <main className="mx-auto w-full max-w-5xl px-4 pt-8 sm:px-6">
        <div className="h-4 w-36 animate-pulse rounded-full bg-cream-soft" />
        <div className="mt-3 h-12 w-64 animate-pulse rounded-2xl bg-cream-soft" />
        <div className="mt-5 h-12 w-full animate-pulse rounded-full bg-cream-soft" />
        <div className="mt-5 flex gap-3 overflow-hidden">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="h-12 w-28 shrink-0 animate-pulse rounded-full bg-cream-soft"
            />
          ))}
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-72 animate-pulse rounded-3xl bg-cream-soft"
            />
          ))}
        </div>
      </main>
    </div>
  );
}
