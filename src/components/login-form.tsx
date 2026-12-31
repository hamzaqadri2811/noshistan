"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Lock, Mail } from "lucide-react";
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
    <form className="space-y-5" onSubmit={submit}>
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
          Email
        </span>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            autoComplete="username"
            className="min-h-[52px] w-full rounded-full border border-border-warm bg-cream-card pl-11 pr-4 text-sm text-charcoal shadow-warm-sm placeholder:text-ink-muted/70"
            type="email"
            placeholder="name@noshistan.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>
      </label>

      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.16em] text-ink-muted">
          Password
        </span>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            autoComplete="current-password"
            className="min-h-[52px] w-full rounded-full border border-border-warm bg-cream-card pl-11 pr-4 text-sm text-charcoal shadow-warm-sm placeholder:text-ink-muted/70"
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>
      </label>

      {error ? (
        <p
          role="alert"
          className="rounded-2xl border border-status-new/30 bg-status-new-bg px-4 py-3 text-xs font-medium text-status-new"
        >
          {error}
        </p>
      ) : null}

      <button
        className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-saffron px-6 text-sm font-bold uppercase tracking-[0.14em] text-charcoal shadow-warm-sm transition-colors hover:bg-charcoal hover:text-cream disabled:opacity-50"
        type="submit"
        disabled={isSubmitting}
      >
        <span>{isSubmitting ? "Signing in..." : "Sign in"}</span>
        {!isSubmitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
      </button>
    </form>
  );
}
