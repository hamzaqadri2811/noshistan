import { connection } from "next/server";
import { StaffRole } from "@/generated/prisma/enums";
import { getTodayKitchenOrders } from "@/lib/kitchen-orders";
import { authorizeStaff } from "@/lib/staff-auth";

export async function GET() {
  await connection();

  try {
    const authorization = await authorizeStaff([StaffRole.KITCHEN]);
    if (!authorization.authorized) {
      return Response.json(
        {
          error:
            authorization.reason === "UNAUTHENTICATED"
              ? "Please sign in."
              : "You do not have access.",
        },
        { status: authorization.reason === "UNAUTHENTICATED" ? 401 : 403 },
      );
    }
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
