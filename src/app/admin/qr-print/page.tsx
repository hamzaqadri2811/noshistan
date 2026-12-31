import { Suspense } from "react";
import { StaffRole } from "@/generated/prisma/enums";
import { QrPrintData } from "@/components/qr-print-data";
import { StaffRoute } from "@/components/staff-route";

export default function AdminQrPrintPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-5xl px-4 py-6">
          <p>Loading table QR codes...</p>
        </main>
      }
    >
      <StaffRoute allowedRoles={[StaffRole.ADMIN]}>
        <Suspense
          fallback={
            <main className="mx-auto max-w-5xl px-4 py-6">
              <p>Loading table QR codes...</p>
            </main>
          }
        >
          <QrPrintData />
        </Suspense>
      </StaffRoute>
    </Suspense>
  );
}
