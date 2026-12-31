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
        <div className="min-h-screen bg-cream-grain px-5 py-16">
          <div className="mx-auto max-w-3xl space-y-6">
            <div className="mx-auto h-14 w-72 animate-pulse rounded-2xl bg-cream-soft" />
            <div className="h-28 w-full animate-pulse rounded-3xl bg-cream-soft" />
            <div className="h-64 w-full animate-pulse rounded-3xl bg-cream-soft" />
          </div>
        </div>
      }
    >
      <OrderStatusData params={params} />
    </Suspense>
  );
}
