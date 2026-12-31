import { StaffRole } from "@/generated/prisma/enums";
import { connection } from "next/server";
import { authorizeStaff } from "@/lib/staff-auth";
import { getPrismaClient } from "@/lib/prisma";
import { createTableQrPng } from "@/lib/table-qr";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ tableNumber: string }> },
) {
  await connection();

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

  try {
    const { tableNumber: tableNumberParam } = await params;
    if (!/^\d+$/.test(tableNumberParam)) {
      return Response.json({ error: "Invalid table number." }, { status: 400 });
    }

    const tableNumber = Number(tableNumberParam);
    if (!Number.isSafeInteger(tableNumber) || tableNumber < 1) {
      return Response.json({ error: "Invalid table number." }, { status: 400 });
    }

    const table = await getPrismaClient().table.findUnique({
      where: { number: tableNumber },
      select: { id: true },
    });
    if (!table) {
      return Response.json({ error: "Table not found." }, { status: 404 });
    }

    const image = await createTableQrPng(tableNumber, request.url);
    const disposition =
      new URL(request.url).searchParams.get("download") === "1"
        ? "attachment"
        : "inline";
    return new Response(new Uint8Array(image), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Disposition": `${disposition}; filename="noshistan-table-${tableNumber}.png"`,
        "Content-Type": "image/png",
      },
    });
  } catch (error) {
    console.error("Table QR code generation failed.", error);
    return Response.json(
      { error: "Could not generate this table's QR code." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
