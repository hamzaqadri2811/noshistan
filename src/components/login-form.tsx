"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getStaffDestination } from "@/app/login/actions";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const supabase = await getSupabaseBrowserClient();
      if (!supabase) {
        throw new Error("Supabase Auth is not configured.");
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        setError("Could not sign in. Check your email and password.");
        return;
      }

      const destination = await getStaffDestination();
      if (!destination.success) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          throw signOutError;
        }
        setError(destination.error);
        return;
      }

      router.replace(destination.destination);
      router.refresh();
    } catch (caughtError) {
      console.error("Staff sign-in failed.", caughtError);
      setError("Could not sign in right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      <label className="block">
        <span className="mb-1 block">Email</span>
        <input
          autoComplete="username"
          className="w-full rounded border px-3 py-2"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label className="block">
        <span className="mb-1 block">Password</span>
        <input
          autoComplete="current-password"
          className="w-full rounded border px-3 py-2"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </label>
      {error ? <p role="alert">{error}</p> : null}
      <button
        className="rounded border px-4 py-2"
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
