import { Suspense } from "react";
import { StaffRole } from "@/generated/prisma/enums";
import { KitchenData } from "@/components/kitchen-data";
import { StaffRoute } from "@/components/staff-route";

export default function KitchenPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-5xl px-4 py-6">
          <p>Loading kitchen orders...</p>
        </main>
      }
    >
      <StaffRoute allowedRoles={[StaffRole.KITCHEN]}>
        <Suspense
          fallback={
            <main className="mx-auto w-full max-w-5xl px-4 py-6">
              <p>Loading kitchen orders...</p>
            </main>
          }
        >
          <KitchenData />
        </Suspense>
      </StaffRoute>
    </Suspense>
  );
}
