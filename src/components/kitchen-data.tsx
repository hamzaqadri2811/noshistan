import { connection } from "next/server";
import { KitchenBoard } from "@/components/kitchen-board";
import { getTodayKitchenOrders } from "@/lib/kitchen-orders";

export async function KitchenData() {
  await connection();
  const orders = await getTodayKitchenOrders();

  return <KitchenBoard initialOrders={orders} />;
}
