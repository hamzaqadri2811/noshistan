import { connection } from "next/server";
import { getTodayKitchenOrders } from "@/lib/kitchen-orders";

export async function GET() {
  await connection();

  try {
    const orders = await getTodayKitchenOrders();
    return Response.json(orders, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Kitchen order refresh failed.", error);
    return Response.json(
      { error: "Could not refresh kitchen orders." },
      { status: 500 },
    );
  }
}
