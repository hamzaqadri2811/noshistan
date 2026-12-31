import { Suspense } from "react";
import { AdminDataView } from "@/components/admin-data";

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-6xl px-4 py-6">
          <p>Loading admin screen...</p>
        </main>
      }
    >
      <AdminDataView />
    </Suspense>
  );
}
