import { connection } from "next/server";
import { QrPrintView } from "@/components/qr-print-view";
import { getPrismaClient } from "@/lib/prisma";

export async function QrPrintData() {
  await connection();
  const tables = await getPrismaClient().table.findMany({
    where: { isActive: true },
    orderBy: { number: "asc" },
    select: { id: true, number: true },
  });

  return <QrPrintView tables={tables} />;
}
