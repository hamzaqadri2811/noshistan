import "server-only";

import { StaffRole } from "@/generated/prisma/enums";
import { getPrismaClient } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase-server";

export type StaffIdentity = {
  id: string;
  name: string;
  role: StaffRole;
};

export type StaffSessionState =
  | { authenticated: false }
  | { authenticated: true; staff: StaffIdentity | null };

export type StaffAuthorization =
  | { authorized: true; staff: StaffIdentity }
  | {
      authorized: false;
      reason: "UNAUTHENTICATED" | "FORBIDDEN";
      staff: StaffIdentity | null;
    };

export async function getStaffSessionState(): Promise<StaffSessionState> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    if (error.name === "AuthSessionMissingError") {
      return { authenticated: false };
    }
    console.error("Supabase staff session validation failed.", error);
    throw new Error("Could not validate the staff session.");
  }

  if (!data.user) {
    return { authenticated: false };
  }

  const email = data.user.email?.trim().toLowerCase();
  if (!email) {
    return { authenticated: true, staff: null };
  }

  const staff = await getPrismaClient().staff.findUnique({
    where: { email },
    select: { id: true, name: true, role: true },
  });

  return { authenticated: true, staff };
}

export async function authorizeStaff(
  allowedRoles: readonly StaffRole[],
): Promise<StaffAuthorization> {
  const session = await getStaffSessionState();
  if (!session.authenticated) {
    return { authorized: false, reason: "UNAUTHENTICATED", staff: null };
  }
  if (!session.staff) {
    return { authorized: false, reason: "FORBIDDEN", staff: null };
  }
  if (session.staff.role !== StaffRole.ADMIN && !allowedRoles.includes(session.staff.role)) {
    return { authorized: false, reason: "FORBIDDEN", staff: session.staff };
  }
  return { authorized: true, staff: session.staff };
}

export async function getStaffActionAuthorizationError(
  allowedRoles: readonly StaffRole[],
): Promise<string | null> {
  try {
    const authorization = await authorizeStaff(allowedRoles);
    if (authorization.authorized) {
      return null;
    }
    return authorization.reason === "UNAUTHENTICATED"
      ? "Please sign in to continue."
      : "You do not have access.";
  } catch (error) {
    console.error("Staff action authorization failed.", error);
    return "Could not verify staff access. Please try again.";
  }
}
