import { Suspense } from "react";
import { OrderStatusData } from "@/components/order-status-data";

export default function OrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto w-full max-w-3xl px-4 py-6">
          <p>Loading order...</p>
        </main>
      }
    >
      <OrderStatusData params={params} />
    </Suspense>
  );
}
