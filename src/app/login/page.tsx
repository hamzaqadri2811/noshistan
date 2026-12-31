import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandWordmark } from "@/components/brand-wordmark";
import { LoginForm } from "@/components/login-form";

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left Charcoal Editorial Side */}
      <div className="relative flex flex-col justify-between overflow-hidden bg-charcoal-grain px-6 py-8 text-cream sm:px-10 lg:col-span-6 lg:px-14 lg:py-12">
        <BrandWordmark href="/" tone="light" size="md" />

        <div className="relative my-10 flex flex-col items-center text-center lg:my-0">
          <div className="relative aspect-square w-56 overflow-hidden rounded-full border-4 border-cream/15 shadow-plate sm:w-72 lg:w-80">
            <Image
              src="/images/hero-thali.jpg"
              alt="Noshistan royal thali platter"
              fill
              priority
              sizes="320px"
              className="object-cover"
            />
          </div>
          <p className="mt-8 text-[11px] font-semibold uppercase tracking-[0.24em] text-saffron">
            Staff Operations Suite
          </p>
          <h2 className="mt-3 max-w-md font-serif text-3xl font-semibold leading-tight sm:text-4xl">
            Every ticket, table, and bill{" "}
            <em className="italic font-medium text-saffron">in sync.</em>
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream/65">
            Live kitchen display, waiter serving board, cashier desk, and admin
            studio — powered by Supabase Auth and realtime updates.
          </p>
        </div>

        <p className="text-center text-xs text-cream/45 lg:text-left">
          Noshistan · Kitchen · Waiter · Cashier · Admin
        </p>
      </div>

      {/* Right Cream Form Side */}
      <main className="flex flex-col justify-center bg-cream-grain px-6 py-12 sm:px-12 lg:col-span-6 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-ink-muted transition-colors hover:text-charcoal"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Noshistan
          </Link>

          <p className="mt-8 text-xs font-semibold uppercase tracking-[0.22em] text-saffron-deep">
            Staff Portal
          </p>
          <h1 className="mt-2 font-serif text-4xl font-semibold tracking-tight text-charcoal sm:text-5xl">
            Welcome{" "}
            <em className="italic font-medium text-saffron">back.</em>
          </h1>
          <p className="mt-3 text-sm text-ink-muted">
            Sign in with your assigned staff email to open your dashboard.
          </p>

          <div className="mt-8">
            <LoginForm />
          </div>
        </div>
      </main>
    </div>
  );
}
