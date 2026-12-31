"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

export function LogoutButton() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function logout() {
    setError(null);
    setIsSigningOut(true);
    try {
      const supabase = await getSupabaseBrowserClient();
      if (!supabase) {
        throw new Error("Supabase Auth is not configured.");
      }
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        throw signOutError;
      }
      router.replace("/login");
      router.refresh();
    } catch (caughtError) {
      console.error("Staff logout failed.", caughtError);
      setError("Could not log out. Please try again.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="flex flex-col items-end">
      <button
        type="button"
        onClick={logout}
        disabled={isSigningOut}
        className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-cream/25 bg-charcoal-soft px-4 text-xs font-semibold uppercase tracking-[0.14em] text-cream transition-colors hover:border-saffron hover:text-saffron disabled:opacity-50"
      >
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{isSigningOut ? "Signing out..." : "Log out"}</span>
      </button>
      {error ? (
        <p role="alert" className="mt-1 text-xs text-saffron">
          {error}
        </p>
      ) : null}
    </div>
  );
}
