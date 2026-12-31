import { connection } from "next/server";
import { StaffRole } from "@/generated/prisma/enums";
import { getAdminData } from "@/lib/admin-data";
import { authorizeStaff } from "@/lib/staff-auth";

export async function GET() {
  await connection();

  try {
    const authorization = await authorizeStaff([StaffRole.ADMIN]);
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
    const adminData = await getAdminData();
    return Response.json(adminData, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("Admin data refresh failed.", error);
    return Response.json(
      { error: "Could not refresh admin data." },
      { status: 500 },
    );
  }
}
