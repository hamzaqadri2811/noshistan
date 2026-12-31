import { connection } from "next/server";
import { getWaiterData } from "@/lib/waiter-data";

export async function GET() {
  await connection();

  try {
    const waiterData = await getWaiterData();
    return Response.json(waiterData, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Waiter order refresh failed.", error);
    return Response.json(
      { error: "Could not refresh waiter orders." },
      { status: 500 },
    );
  }
}
