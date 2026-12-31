import { connection } from "next/server";
import { AdminBoard } from "@/components/admin-board";
import { getAdminData } from "@/lib/admin-data";

export async function AdminDataView() {
  await connection();
  const adminData = await getAdminData();

  return <AdminBoard initialData={adminData} />;
}
