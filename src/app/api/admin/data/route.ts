import { connection } from "next/server";
import { getAdminData } from "@/lib/admin-data";

export async function GET() {
  await connection();

  try {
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
