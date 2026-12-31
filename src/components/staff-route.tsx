import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { StaffRole } from "@/generated/prisma/enums";
import { authorizeStaff } from "@/lib/staff-auth";
import { StaffHeader } from "@/components/staff-header";

type StaffRouteProps = {
  allowedRoles: readonly StaffRole[];
  children: ReactNode;
};

export async function StaffRoute({
  allowedRoles,
  children,
}: StaffRouteProps) {
  const authorization = await authorizeStaff(allowedRoles);
  if (!authorization.authorized && authorization.reason === "UNAUTHENTICATED") {
    redirect("/login");
  }

  if (!authorization.authorized) {
    return (
      <>
        <StaffHeader staff={authorization.staff} />
        <main className="mx-auto w-full max-w-5xl px-4 py-6">
          <p>You do not have access</p>
        </main>
      </>
    );
  }

  return (
    <>
      <StaffHeader staff={authorization.staff} />
      {children}
    </>
  );
}
