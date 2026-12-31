import { Suspense } from "react";
import { StaffRole } from "@/generated/prisma/enums";
import { WaiterDataView } from "@/components/waiter-data";
import { StaffRoute } from "@/components/staff-route";

export default function WaiterPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-4 py-6">
          <p>Loading waiter screen...</p>
        </main>
      }
    >
      <StaffRoute allowedRoles={[StaffRole.WAITER]}>
        <Suspense
          fallback={
            <main className="mx-auto w-full max-w-5xl px-4 py-6">
              <p>Loading waiter screen...</p>
            </main>
          }
        >
          <WaiterDataView />
        </Suspense>
      </StaffRoute>
    </Suspense>
  );
}
