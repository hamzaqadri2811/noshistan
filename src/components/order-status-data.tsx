import { OrderStatusView } from "@/components/order-status-view";
import { getOrderSummary } from "@/lib/orders";

export async function OrderStatusData({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const order = await getOrderSummary(orderId);

  if (!order) {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-6">
        <p>Order not found.</p>
      </main>
    );
  }

  return <OrderStatusView initialOrder={order} />;
}
