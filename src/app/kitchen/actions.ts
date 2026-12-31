"use server";

import { revalidatePath } from "next/cache";
import { OrderStatus } from "@/generated/prisma/enums";
import { StaffRole } from "@/generated/prisma/enums";
import { getPrismaClient } from "@/lib/prisma";
import { getStaffActionAuthorizationError } from "@/lib/staff-auth";

type AdvanceOrderResult =
  | { success: true; orderId: string; status: "PREPARING" | "READY" }
  | { success: false; error: string };

export async function advanceOrderStatus(
  orderId: string,
): Promise<AdvanceOrderResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.KITCHEN,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  if (!orderId || orderId.length > 100) {
    return { success: false, error: "Invalid order number." };
  }

  try {
    const prisma = getPrismaClient();
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { status: true },
    });

    if (!order) {
      return { success: false, error: "Order not found." };
    }

    const nextStatus =
      order.status === OrderStatus.NEW
        ? OrderStatus.PREPARING
        : order.status === OrderStatus.PREPARING
          ? OrderStatus.READY
          : null;

    if (!nextStatus) {
      return {
        success: false,
        error: "This order has already changed status.",
      };
    }

    const result = await prisma.order.updateMany({
      where: { id: orderId, status: order.status },
      data: {
        status: nextStatus,
        ...(nextStatus === OrderStatus.READY ? { readyAt: new Date() } : {}),
      },
    });

    if (result.count !== 1) {
      return {
        success: false,
        error: "This order has already changed status. Refresh and try again.",
      };
    }

    revalidatePath("/kitchen");
    return { success: true, orderId, status: nextStatus };
  } catch (error) {
    console.error("Kitchen order status update failed.", error);
    return {
      success: false,
      error: "Could not update this order. Please try again.",
    };
  }
}
