import { Suspense } from "react";
import { StaffRole } from "@/generated/prisma/enums";
import { CashierDataView } from "@/components/cashier-data";
import { StaffRoute } from "@/components/staff-route";

export default function CashierPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-4 py-6">
          <p>Loading cashier screen...</p>
        </main>
      }
    >
      <StaffRoute allowedRoles={[StaffRole.CASHIER]}>
        <Suspense
          fallback={
            <main className="mx-auto w-full max-w-5xl px-4 py-6">
              <p>Loading cashier screen...</p>
            </main>
          }
        >
          <CashierDataView />
        </Suspense>
      </StaffRoute>
    </Suspense>
  );
}
