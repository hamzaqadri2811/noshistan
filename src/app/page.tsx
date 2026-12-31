import { Suspense } from "react";
import { MenuData } from "@/components/menu-data";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <h1 className="mb-8 text-3xl font-semibold">Noshistan Menu</h1>
      <Suspense fallback={<p>Loading menu...</p>}>
        <MenuData />
      </Suspense>
    </main>
  );
}
