import { getOrderSummary } from "@/lib/orders";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orderId: string }> },
) {
  const { orderId } = await params;

  try {
    const order = await getOrderSummary(orderId);
    if (!order) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }
    return Response.json(order, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Order status lookup failed.", error);
    return Response.json(
      { error: "Unable to load this order right now." },
      { status: 500 },
    );
  }
}
