import { Suspense } from "react";
import { LandingData } from "@/components/landing-data";

export default function Home() {
  return (
    <Suspense fallback={<LandingFallback />}>
      <LandingData />
    </Suspense>
  );
}

function LandingFallback() {
  return (
    <div className="min-h-screen bg-cream-grain text-charcoal">
      <div className="h-9 bg-charcoal" />
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-6">
            <div className="h-4 w-44 animate-pulse rounded-full bg-cream-soft" />
            <div className="h-20 w-full max-w-md animate-pulse rounded-2xl bg-cream-soft" />
            <div className="h-6 w-80 animate-pulse rounded-full bg-cream-soft" />
            <div className="h-14 w-56 animate-pulse rounded-full bg-saffron-soft" />
          </div>
          <div className="mx-auto aspect-square w-full max-w-[460px] animate-pulse rounded-full bg-cream-soft lg:col-span-6" />
        </div>
      </div>
    </div>
  );
}
