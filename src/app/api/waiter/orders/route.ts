import { connection } from "next/server";
import { StaffRole } from "@/generated/prisma/enums";
import { getWaiterData } from "@/lib/waiter-data";
import { authorizeStaff } from "@/lib/staff-auth";

export async function GET() {
  await connection();

  try {
    const authorization = await authorizeStaff([StaffRole.WAITER]);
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
