"use server";

import { OrderStatus, PaymentMethod } from "@/generated/prisma/enums";
import { StaffRole } from "@/generated/prisma/enums";
import { getPrismaClient } from "@/lib/prisma";
import { getStaffActionAuthorizationError } from "@/lib/staff-auth";

type PaymentMethodInput = "CASH" | "CARD";

type MarkTablePaidResult =
  | { success: true; paidOrderCount: number; paidTotal: number }
  | { success: false; error: string };

class PaymentConflictError extends Error {}

export async function markTablePaid(
  tableId: string,
  paymentMethod: PaymentMethodInput,
  expectedOrderIds: string[],
): Promise<MarkTablePaidResult> {
  const authorizationError = await getStaffActionAuthorizationError([
    StaffRole.CASHIER,
  ]);
  if (authorizationError) {
    return { success: false, error: authorizationError };
  }

  if (typeof tableId !== "string" || !tableId || tableId.length > 100) {
    return { success: false, error: "Invalid table." };
  }
  if (paymentMethod !== "CASH" && paymentMethod !== "CARD") {
    return { success: false, error: "Invalid payment method." };
  }
  if (
    !Array.isArray(expectedOrderIds) ||
    expectedOrderIds.length === 0 ||
    expectedOrderIds.length > 500 ||
    expectedOrderIds.some(
      (orderId) => typeof orderId !== "string" || orderId.length > 100,
    ) ||
    new Set(expectedOrderIds).size !== expectedOrderIds.length
  ) {
    return { success: false, error: "The table bill changed. Refresh and retry." };
  }

  try {
    const result = await getPrismaClient().$transaction(async (transaction) => {
      const servedOrders = await transaction.order.findMany({
        where: { tableId, status: OrderStatus.SERVED },
        select: { id: true, total: true },
      });
      const currentOrderIds = servedOrders
        .map((order) => order.id)
        .sort();
      const requestedOrderIds = [...expectedOrderIds].sort();
      if (
        currentOrderIds.length === 0 ||
        currentOrderIds.some(
          (orderId, index) => orderId !== requestedOrderIds[index],
        ) ||
        currentOrderIds.length !== requestedOrderIds.length
      ) {
        return {
          success: false as const,
          error: "The table bill changed. Refresh and confirm the new total.",
        };
      }

      const update = await transaction.order.updateMany({
        where: { tableId, status: OrderStatus.SERVED },
        data: {
          status: OrderStatus.PAID,
          paymentMethod:
            paymentMethod === "CASH" ? PaymentMethod.CASH : PaymentMethod.CARD,
          paidAt: new Date(),
        },
      });
      if (update.count !== servedOrders.length) {
        throw new PaymentConflictError();
      }

      return {
        success: true as const,
        paidOrderCount: update.count,
        paidTotal: servedOrders.reduce((sum, order) => sum + order.total, 0),
      };
    });

    if (!result.success) {
      return result;
    }

    return result;
  } catch (error) {
    if (error instanceof PaymentConflictError) {
      return {
        success: false,
        error: "The table bill changed. Refresh and confirm the new total.",
      };
    }
    console.error("Cashier payment update failed.", error);
    return {
      success: false,
      error: "Could not record this payment. Please try again.",
    };
  }
}
