import { connection } from "next/server";
import { getCashierData } from "@/lib/cashier-data";

export async function GET() {
  await connection();

  try {
    const cashierData = await getCashierData();
    return Response.json(cashierData, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Cashier data refresh failed.", error);
    return Response.json(
      { error: "Could not refresh cashier data." },
      { status: 500 },
    );
  }
}
