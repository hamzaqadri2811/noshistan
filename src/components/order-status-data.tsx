import Link from "next/link";
import { ArrowLeft, Receipt } from "lucide-react";
import { BrandWordmark } from "@/components/brand-wordmark";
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
      <main className="flex min-h-screen flex-col items-center justify-center bg-cream-grain px-6 py-16 text-center">
        <BrandWordmark href="/" size="lg" />
        <div className="mt-10 w-full max-w-md rounded-3xl border border-border-warm bg-cream-card p-8 shadow-warm">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-cream-soft text-ink-muted">
            <Receipt className="h-7 w-7" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-serif text-3xl font-semibold text-charcoal">
            Order not found.
          </h1>
          <p className="mt-2 text-sm text-ink-muted">
            Check the link or place a fresh order from Table 1.
          </p>
          <Link
            href="/menu/1"
            className="mt-6 inline-flex min-h-[48px] items-center gap-2 rounded-full bg-saffron px-6 text-sm font-semibold text-charcoal hover:bg-charcoal hover:text-cream"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Open Table 1 Menu
          </Link>
        </div>
      </main>
    );
  }

  return <OrderStatusView initialOrder={order} />;
}
