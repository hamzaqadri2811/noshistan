"use server";

import { StaffRole } from "@/generated/prisma/enums";
import { getStaffSessionState } from "@/lib/staff-auth";

const roleDestinations: Record<StaffRole, string> = {
  [StaffRole.ADMIN]: "/admin",
  [StaffRole.KITCHEN]: "/kitchen",
  [StaffRole.WAITER]: "/waiter",
  [StaffRole.CASHIER]: "/cashier",
};

export async function getStaffDestination(): Promise<
  | { success: true; destination: string }
  | { success: false; error: string }
> {
  const session = await getStaffSessionState();
  if (!session.authenticated) {
    return { success: false, error: "Please sign in again." };
  }
  if (!session.staff) {
    return {
      success: false,
      error: "This account does not have staff access. Contact an administrator.",
    };
  }
  return {
    success: true,
    destination: roleDestinations[session.staff.role],
  };
}
