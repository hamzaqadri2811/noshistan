import { Suspense } from "react";
import { KitchenData } from "@/components/kitchen-data";

export default function KitchenPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-4 py-6">
          <p>Loading kitchen orders...</p>
        </main>
      }
    >
      <KitchenData />
    </Suspense>
  );
}
