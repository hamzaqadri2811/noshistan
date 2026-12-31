"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
    <div>
      <button type="button" onClick={logout} disabled={isSigningOut}>
        {isSigningOut ? "Logging out..." : "Log out"}
      </button>
      {error ? <p role="alert">{error}</p> : null}
    </div>
  );
}
