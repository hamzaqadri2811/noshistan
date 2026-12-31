import { Suspense } from "react";
import { WaiterDataView } from "@/components/waiter-data";

export default function WaiterPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-4 py-6">
          <p>Loading waiter screen...</p>
        </main>
      }
    >
      <WaiterDataView />
    </Suspense>
  );
}
