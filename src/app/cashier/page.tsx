import { Suspense } from "react";
import { CashierDataView } from "@/components/cashier-data";

export default function CashierPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-4 py-6">
          <p>Loading cashier screen...</p>
        </main>
      }
    >
      <CashierDataView />
    </Suspense>
  );
}
