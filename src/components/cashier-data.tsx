import { connection } from "next/server";
import { CashierBoard } from "@/components/cashier-board";
import { getCashierData } from "@/lib/cashier-data";

export async function CashierDataView() {
  await connection();
  const cashierData = await getCashierData();

  return <CashierBoard initialData={cashierData} />;
}
