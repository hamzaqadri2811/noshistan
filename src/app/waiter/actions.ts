"use server";

import { revalidatePath } from "next/cache";
import { OrderStatus } from "@/generated/prisma/enums";
import { StaffRole } from "@/generated/prisma/enums";
import { getPrismaClient } from "@/lib/prisma";
import { getStaffActionAuthorizationError } from "@/lib/staff-auth";

type MarkServedResult =
  | { success: true; orderId: string; status: "SERVED" }
  | { success: false; error: string };

export async function markOrderServed(
  orderId: string,
): Promise<MarkServedResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.WAITER,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  if (!orderId || orderId.length > 100) {
    return { success: false, error: "Invalid order number." };
  }

  try {
    const result = await getPrismaClient().order.updateMany({
      where: { id: orderId, status: OrderStatus.READY },
      data: { status: OrderStatus.SERVED },
    });

    if (result.count !== 1) {
      return {
        success: false,
        error: "This order is no longer ready. Refresh and try again.",
      };
    }

    revalidatePath("/waiter");
    revalidatePath("/kitchen");
    return { success: true, orderId, status: "SERVED" };
  } catch (error) {
    console.error("Waiter order status update failed.", error);
    return {
      success: false,
      error: "Could not mark this order as served. Please try again.",
    };
  }
}
