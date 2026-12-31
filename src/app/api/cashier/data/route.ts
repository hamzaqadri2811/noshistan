import { connection } from "next/server";
import { StaffRole } from "@/generated/prisma/enums";
import { getCashierData } from "@/lib/cashier-data";
import { authorizeStaff } from "@/lib/staff-auth";

export async function GET() {
  await connection();

  try {
    const authorization = await authorizeStaff([StaffRole.CASHIER]);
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
