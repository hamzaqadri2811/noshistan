import Link from "next/link";
import { BrandWordmark } from "@/components/brand-wordmark";
import { LogoutButton } from "@/components/logout-button";
import type { StaffIdentity } from "@/lib/staff-auth";

type StaffHeaderProps = {
  staff: StaffIdentity | null;
};

const navLinks = [
  { href: "/kitchen", label: "Kitchen", roles: ["ADMIN", "KITCHEN"] },
  { href: "/waiter", label: "Waiter", roles: ["ADMIN", "WAITER"] },
  { href: "/cashier", label: "Cashier", roles: ["ADMIN", "CASHIER"] },
  { href: "/admin", label: "Admin", roles: ["ADMIN"] },
];

export function StaffHeader({ staff }: StaffHeaderProps) {
  const visibleLinks = staff
    ? navLinks.filter((link) => link.roles.includes(staff.role))
    : [];

  return (
    <header className="sticky top-0 z-40 border-b border-charcoal-line bg-charcoal text-cream">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-4">
          <BrandWordmark href="/" tone="light" size="sm" />
          <span className="inline-flex min-h-[28px] items-center rounded-full bg-saffron px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-charcoal">
            {staff?.role ?? "No role"}
          </span>
        </div>

        {visibleLinks.length > 1 && (
          <nav
            aria-label="Staff views"
            className="hidden items-center gap-1 rounded-full bg-charcoal-soft p-1 md:flex"
          >
            {visibleLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="inline-flex min-h-[36px] items-center rounded-full px-4 text-xs font-semibold uppercase tracking-[0.14em] text-cream/75 transition-colors hover:bg-charcoal hover:text-saffron"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-3">
          <span className="hidden text-xs font-medium text-cream/70 sm:inline">
            {staff?.name ?? "Staff account"}
          </span>
          <LogoutButton />
        </div>
      </div>
    </header>
  );
}
