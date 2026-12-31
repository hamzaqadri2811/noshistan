import { connection } from "next/server";
import { WaiterBoard } from "@/components/waiter-board";
import { getWaiterData } from "@/lib/waiter-data";

export async function WaiterDataView() {
  await connection();
  const waiterData = await getWaiterData();

  return <WaiterBoard initialData={waiterData} />;
}
