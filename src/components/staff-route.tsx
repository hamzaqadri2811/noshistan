import { redirect } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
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
        <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col items-center justify-center px-5 text-center">
          <div className="w-full rounded-3xl border border-border-warm bg-cream-card p-8 shadow-warm">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-status-new-bg text-status-new">
              <ShieldAlert className="h-7 w-7" aria-hidden="true" />
            </span>
            <h1 className="mt-5 font-serif text-3xl font-semibold text-charcoal">
              Access restricted
            </h1>
            <p className="mt-2 text-sm text-ink-muted">
              You do not have permission to open this staff view.
            </p>
            <Link
              href="/login"
              className="mt-6 inline-flex min-h-[44px] items-center rounded-full bg-charcoal px-6 text-xs font-semibold uppercase tracking-[0.14em] text-cream hover:bg-saffron hover:text-charcoal"
            >
              Switch account
            </Link>
          </div>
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
