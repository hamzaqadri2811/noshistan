import { Suspense } from "react";
import { StaffRole } from "@/generated/prisma/enums";
import { AdminDataView } from "@/components/admin-data";
import { StaffRoute } from "@/components/staff-route";

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-6">
          <p>Loading admin screen...</p>
        </main>
      }
    >
      <StaffRoute allowedRoles={[StaffRole.ADMIN]}>
        <Suspense
          fallback={
            <main className="mx-auto w-full max-w-6xl px-4 py-6">
              <p>Loading admin screen...</p>
            </main>
          }
        >
          <AdminDataView />
        </Suspense>
      </StaffRoute>
    </Suspense>
  );
}
