import type { StaffIdentity } from "@/lib/staff-auth";
import { LogoutButton } from "@/components/logout-button";

type StaffHeaderProps = {
  staff: StaffIdentity | null;
};

export function StaffHeader({ staff }: StaffHeaderProps) {
  return (
    <header className="flex items-center justify-between gap-4 border-b px-4 py-3">
      <p>
        {staff?.name ?? "Staff account"}
        {" · "}
        {staff?.role ?? "No role"}
      </p>
      <LogoutButton />
    </header>
  );
}
