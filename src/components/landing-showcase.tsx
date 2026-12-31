"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import {
  ArrowRight,
  Clock,
  Flame,
  MapPin,
  QrCode,
  Sparkles,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { AnimatedCounter } from "@/components/animated-counter";
import { BrandWordmark } from "@/components/brand-wordmark";
import { SpiceIndicator } from "@/components/spice-indicator";
import type { MenuEntry } from "@/lib/menu-types";
import { formatPKR, getCategoryImage } from "@/lib/plate-builder";

type LandingShowcaseProps = {
  categories: { id: string; name: string; itemCount: number }[];
  featuredItems: MenuEntry[];
  previewItems: MenuEntry[];
  totalDishCount: number;
};

const marqueeDishes = [
  "BIRYANI",
  "SHINWARI KARAHI",
  "SEEKH KEBAB",
  "MALAI BOTI",
  "BUTTER CHICKEN",
  "BEEF NIHARI",
  "GARLIC NAAN",
  "MINT MARGARITA",
  "CHAPLI KEBAB",
  "MANGO LASSI",
  "KASHMIRI CHAI",
  "PISTACHIO BAKLAVA",
];

const featuredKickers = [
  "01 / GHAR JAISA COMFORT",
  "02 / OVER GLOWING EMBERS",
  "03 / HOUSE SIGNATURE",
];

const steps = [
  {
    number: "01",
    title: "Scan QR",
    description:
      "Point your camera at the charcoal table card. No app downloads, no waiting for a printed menu.",
    icon: QrCode,
  },
  {
    number: "02",
    title: "Pick your plate",
    description:
      "Choose your portion, toss on garlic naan, masala fries, raita, and chutneys — watch your plate build live.",
    icon: UtensilsCrossed,
  },
  {
    number: "03",
    title: "We bring it hot",
    description:
      "Your ticket fires straight to our kitchen screen. Track every step from Received to Served in real time.",
    icon: Flame,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export function LandingShowcase({
  categories,
  featuredItems,
  previewItems,
  totalDishCount,
}: LandingShowcaseProps) {
  const heroRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  const chipY1 = useTransform(scrollYProgress, [0, 1], [0, -34]);
  const chipY2 = useTransform(scrollYProgress, [0, 1], [0, 28]);
  const plateRotate = useTransform(scrollYProgress, [0, 1], [0, 16]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-cream-grain text-charcoal">
      {/* Charcoal Announcement Bar */}
      <div className="bg-charcoal px-4 py-2.5 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-cream/90">
        <span className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 text-saffron">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Interactive Demo
          </span>
          <span aria-hidden="true" className="hidden text-cream/40 sm:inline">
            /
          </span>
          <span>Live QR Table Ordering &amp; Kitchen System</span>
          <span aria-hidden="true" className="hidden text-cream/40 sm:inline">
            /
          </span>
          <Link
            href="/menu/1"
            className="underline decoration-saffron underline-offset-4 transition-colors hover:text-saffron"
          >
            Open Table 1
          </Link>
        </span>
      </div>

      {/* Cream Editorial Nav */}
      <header className="sticky top-0 z-40 border-b border-border-warm bg-cream/95 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
          <BrandWordmark href="/" tone="dark" size="md" />

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-xs font-medium uppercase tracking-[0.18em] text-ink-muted md:flex"
          >
            <a href="#featured" className="transition-colors hover:text-charcoal">
              Signatures
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-charcoal">
              How it works
            </a>
            <a href="#menu-preview" className="transition-colors hover:text-charcoal">
              Menu
            </a>
            <a href="#ambiance" className="transition-colors hover:text-charcoal">
              Our Space
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-full border border-charcoal/25 px-4 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal transition-colors hover:border-charcoal hover:bg-charcoal hover:text-cream sm:px-5"
            >
              Staff Login
            </Link>
            <Link
              href="/menu/1"
              className="hidden min-h-[44px] items-center gap-1.5 rounded-full bg-saffron px-5 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal transition-colors hover:bg-saffron-deep hover:text-cream sm:inline-flex"
            >
              Table 1
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        ref={heroRef}
        className="relative mx-auto w-full max-w-7xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:pb-24 lg:pt-20"
      >
        <div className="grid items-center gap-14 lg:grid-cols-12 lg:gap-10">
          {/* Left Copy */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <p className="inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">
              <span className="inline-block h-px w-8 bg-saffron" aria-hidden="true" />
              00 / Karachi Heritage Kitchen
            </p>

            <h1 className="mt-6 font-serif text-[clamp(3.3rem,7.2vw,6.2rem)] font-semibold leading-[0.94] tracking-[-0.03em] text-charcoal">
              Good food,{" "}
              <em className="font-serif italic font-medium text-saffron">
                made fresh.
              </em>
            </h1>

            <p className="mt-7 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
              Slow-simmered karahis, saffron-layered dum biryanis, and glowing
              charcoal kebabs — ordered straight from your table in seconds and
              tracked live to your plate.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/menu/1"
                className="group inline-flex min-h-[56px] items-center gap-3 rounded-full bg-saffron px-8 text-sm font-semibold uppercase tracking-[0.12em] text-charcoal shadow-warm transition-all duration-200 hover:-translate-y-0.5 hover:bg-saffron-deep hover:text-cream"
              >
                <span>Scan. Order. Enjoy.</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>
              <a
                href="#featured"
                className="inline-flex min-h-[56px] items-center rounded-full border border-charcoal/25 px-7 text-sm font-semibold text-charcoal transition-colors hover:border-charcoal hover:bg-cream-soft"
              >
                Explore Signatures
              </a>
            </div>

            <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-border-warm pt-7">
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                  Menu
                </dt>
                <dd className="mt-1 font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
                  <AnimatedCounter value={totalDishCount} suffix="+" />
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                  Avg Serve
                </dt>
                <dd className="mt-1 font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
                  <AnimatedCounter value={14} suffix="m" />
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-[0.16em] text-ink-muted">
                  Rating
                </dt>
                <dd className="mt-1 font-serif text-2xl font-semibold text-charcoal sm:text-3xl">
                  <AnimatedCounter value={4.9} decimals={1} />
                </dd>
              </div>
            </dl>
          </motion.div>

          {/* Right Circular Hero Dish */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            className="relative mx-auto flex w-full max-w-[520px] items-center justify-center lg:col-span-6 lg:max-w-[560px]"
          >
            {/* Outer slowly rotating ring text */}
            <motion.svg
              aria-hidden="true"
              viewBox="0 0 400 400"
              className="pointer-events-none absolute -inset-4 h-[calc(100%+2rem)] w-[calc(100%+2rem)] text-saffron/70 sm:-inset-7 sm:h-[calc(100%+3.5rem)] sm:w-[calc(100%+3.5rem)]"
              animate={{ rotate: 360 }}
              transition={{ duration: 48, repeat: Infinity, ease: "linear" }}
            >
              <defs>
                <path
                  id="heroRingPath"
                  d="M 200, 200 m -176, 0 a 176,176 0 1,1 352,0 a 176,176 0 1,1 -352,0"
                />
              </defs>
              <circle
                cx="200"
                cy="200"
                r="160"
                fill="none"
                stroke="#E8890C"
                strokeWidth="1"
                strokeDasharray="4 6"
                opacity="0.55"
              />
              <text
                fill="#1F1A17"
                fontSize="11.5"
                fontWeight="600"
                letterSpacing="4.2"
                opacity="0.62"
              >
                <textPath href="#heroRingPath">
                  SLOW SIMMERED • CHARCOAL SEARED • MADE FRESH • KARACHI CRAFT •{" "}
                </textPath>
              </text>
            </motion.svg>

            {/* Giant circular plate */}
            <motion.div
              style={{ rotate: plateRotate }}
              className="relative aspect-square w-full overflow-hidden rounded-full border-4 border-cream-card shadow-plate"
            >
              <motion.div
                className="relative h-full w-full"
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 120, repeat: Infinity, ease: "linear" }}
              >
                <Image
                  src="/images/hero-thali.jpg"
                  alt="Royal Noshistan thali platter with saffron biryani, mutton karahi, seekh kebabs, raita, mint chutney, and garlic naan"
                  fill
                  priority
                  sizes="(max-width: 1024px) 90vw, 560px"
                  className="object-cover"
                />
              </motion.div>
            </motion.div>

            {/* Floating Rating Badge */}
            <motion.div
              style={{ y: chipY1 }}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.45, duration: 0.6 }}
              className="absolute left-0 top-6 flex items-center gap-2.5 rounded-full border border-border-warm bg-cream-card px-4 py-2.5 shadow-warm-sm sm:-left-6 sm:top-10"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-saffron-soft text-saffron-deep">
                <Star className="h-4 w-4 fill-saffron text-saffron" aria-hidden="true" />
              </span>
              <div className="leading-tight">
                <p className="text-xs font-bold text-charcoal">4.9 rated</p>
                <p className="text-[11px] text-ink-muted">2,400+ plates</p>
              </div>
            </motion.div>

            {/* Floating Price Badge */}
            <motion.div
              style={{ y: chipY2 }}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.55, duration: 0.6 }}
              className="absolute bottom-6 right-0 rounded-2xl bg-charcoal px-4 py-3 text-cream shadow-warm sm:-right-4 sm:bottom-10"
            >
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-saffron">
                Royal Thali
              </p>
              <p className="mt-0.5 font-serif text-xl font-semibold">
                Rs. 1,450
              </p>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Charcoal Marquee Strip */}
      <div
        aria-label="Popular dishes"
        className="overflow-hidden border-y border-charcoal-line bg-charcoal-grain py-4 text-cream"
      >
        <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
          {[...marqueeDishes, ...marqueeDishes].map((dish, idx) => (
            <span
              key={`${dish}-${idx}`}
              className="inline-flex items-center gap-8 text-xs font-semibold uppercase tracking-[0.26em]"
            >
              <span>{dish}</span>
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rotate-45 bg-saffron"
              />
            </span>
          ))}
        </div>
      </div>

      {/* Featured Dishes — Editorial Alternating Rows */}
      <section
        id="featured"
        className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:py-28"
      >
        <motion.div
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          className="mb-16 flex flex-col justify-between gap-4 border-b border-border-warm pb-8 sm:flex-row sm:items-end"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-saffron-deep">
              01 / House Signatures
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.4rem,5vw,4rem)] font-semibold leading-[1.02] tracking-[-0.02em]">
              Plates everyone{" "}
              <em className="italic font-medium text-saffron">orders twice.</em>
            </h2>
          </div>
          <Link
            href="/menu/1"
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-charcoal transition-colors hover:text-saffron-deep"
          >
            View full menu
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </motion.div>

        <div className="space-y-20 lg:space-y-28">
          {featuredItems.map((item, idx) => {
            const isReversed = idx % 2 === 1;
            return (
              <motion.article
                key={item.id}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.2 }}
                className={`grid items-center gap-10 lg:grid-cols-12 lg:gap-16`}
              >
                <div
                  className={`relative mx-auto w-full max-w-[440px] lg:col-span-6 ${
                    isReversed ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  <div className="group relative aspect-square overflow-hidden rounded-full border-4 border-cream-card shadow-plate transition-transform duration-500 hover:-translate-y-1.5">
                    <Image
                      src={item.imageUrl ?? getCategoryImage(item.categoryName)}
                      alt={item.name}
                      fill
                      sizes="(max-width: 1024px) 85vw, 440px"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-border-warm bg-cream-card px-5 py-2 shadow-warm-sm">
                    <span className="font-serif text-lg font-semibold text-charcoal">
                      {formatPKR(item.price)}
                    </span>
                  </div>
                </div>

                <div
                  className={`lg:col-span-6 ${
                    isReversed ? "lg:order-1 lg:pr-6" : "lg:order-2 lg:pl-6"
                  }`}
                >
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-ink-muted">
                    {featuredKickers[idx] ?? `0${idx + 1} / ${item.categoryName}`}
                  </p>
                  <h3 className="mt-4 font-serif text-[clamp(2.2rem,4.5vw,3.8rem)] font-semibold leading-[1.0] tracking-[-0.025em] text-charcoal">
                    {item.name}
                  </h3>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <span className="rounded-full bg-cream-soft px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-charcoal">
                      {item.categoryName}
                    </span>
                    <SpiceIndicator level={item.spiceLevel} showLabel />
                  </div>
                  <p className="mt-5 max-w-lg text-base leading-relaxed text-ink-muted sm:text-lg">
                    {item.description}
                  </p>
                  <div className="mt-8 flex flex-wrap items-center gap-6">
                    <span className="font-serif text-3xl font-bold text-charcoal sm:text-4xl">
                      {formatPKR(item.price)}
                    </span>
                    <Link
                      href={`/menu/1?dish=${encodeURIComponent(item.id)}`}
                      className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-charcoal px-6 text-sm font-semibold text-cream transition-all duration-200 hover:-translate-y-0.5 hover:bg-saffron hover:text-charcoal"
                    >
                      Customize this plate
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-y border-border-warm bg-cream-soft/70 py-20 lg:py-24"
      >
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
            className="max-w-2xl"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-saffron-deep">
              02 / Table Flow
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.2rem,4.5vw,3.6rem)] font-semibold leading-[1.05] tracking-[-0.02em]">
              From scan to{" "}
              <em className="italic font-medium text-saffron">first bite.</em>
            </h2>
          </motion.div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <motion.article
                  key={step.number}
                  variants={fadeUp}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ delay: idx * 0.08 }}
                  className="group rounded-3xl border border-border-warm bg-cream-card p-8 shadow-warm-sm transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-serif text-4xl font-semibold text-saffron/90">
                      {step.number}
                    </span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-charcoal text-cream transition-colors group-hover:bg-saffron group-hover:text-charcoal">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-8 font-serif text-2xl font-semibold text-charcoal">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                    {step.description}
                  </p>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Menu Preview Grid */}
      <section
        id="menu-preview"
        className="mx-auto w-full max-w-7xl px-5 py-20 sm:px-8 lg:py-28"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-saffron-deep">
              03 / Explore the Menu
            </p>
            <h2 className="mt-3 font-serif text-[clamp(2.2rem,4.5vw,3.6rem)] font-semibold leading-[1.05] tracking-[-0.02em]">
              Six kitchens,{" "}
              <em className="italic font-medium text-saffron">one table.</em>
            </h2>
          </div>
          <Link
            href="/menu/1"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-saffron px-6 text-sm font-semibold text-charcoal transition-colors hover:bg-saffron-deep hover:text-cream"
          >
            Order from Table 1
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Circular Category Strip */}
        <div className="no-scrollbar mt-10 flex gap-5 overflow-x-auto pb-2">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/menu/1?category=${encodeURIComponent(category.name)}`}
              className="group flex shrink-0 flex-col items-center gap-2.5 text-center"
            >
              <span className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-border-warm bg-cream-card shadow-warm-sm transition-all duration-300 group-hover:scale-105 group-hover:border-saffron sm:h-28 sm:w-28">
                <Image
                  src={getCategoryImage(category.name)}
                  alt={category.name}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </span>
              <span className="text-sm font-semibold text-charcoal transition-colors group-hover:text-saffron-deep">
                {category.name}
              </span>
              <span className="-mt-1.5 text-[11px] uppercase tracking-[0.14em] text-ink-muted">
                {category.itemCount} items
              </span>
            </Link>
          ))}
        </div>

        {/* Preview Dish Cards */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {previewItems.map((item, idx) => (
            <motion.article
              key={item.id}
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.15 }}
              transition={{ delay: (idx % 3) * 0.06 }}
              className="group flex flex-col rounded-3xl border border-border-warm bg-cream-card p-5 shadow-warm-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-warm"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full border-2 border-cream-soft shadow-warm-sm">
                  <Image
                    src={item.imageUrl ?? getCategoryImage(item.categoryName)}
                    alt={item.name}
                    fill
                    sizes="96px"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <span className="rounded-full bg-cream-soft px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-muted">
                  {item.categoryName}
                </span>
              </div>

              <h3 className="mt-5 font-serif text-2xl font-semibold leading-tight text-charcoal">
                {item.name}
              </h3>
              <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-ink-muted">
                {item.description}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-border-warm pt-4">
                <div className="flex items-center gap-2.5">
                  <span className="font-serif text-xl font-bold text-charcoal">
                    {formatPKR(item.price)}
                  </span>
                  <SpiceIndicator level={item.spiceLevel} />
                </div>
                <Link
                  href={`/menu/1?dish=${encodeURIComponent(item.id)}`}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-charcoal px-4 text-xs font-semibold text-cream transition-colors hover:bg-saffron hover:text-charcoal"
                >
                  Order
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Ambiance & Pull Quote Section */}
      <section
        id="ambiance"
        className="bg-charcoal-grain py-20 text-cream lg:py-28"
      >
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
              className="lg:col-span-7"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-charcoal-line shadow-plate">
                <Image
                  src="/images/ambiance-dining.jpg"
                  alt="Warm candlelit Noshistan dining room with brass pendant lamps and cream linen tables"
                  fill
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  className="object-cover"
                />
              </div>
              <div className="mt-5 grid grid-cols-2 gap-5">
                <div className="relative aspect-[3/2] overflow-hidden rounded-3xl border border-charcoal-line">
                  <Image
                    src="/images/ambiance-grill.jpg"
                    alt="Chef grilling spiced seekh kebabs over glowing charcoal embers"
                    fill
                    sizes="(max-width: 1024px) 50vw, 30vw"
                    className="object-cover"
                  />
                </div>
                <div className="relative aspect-[3/2] overflow-hidden rounded-3xl border border-charcoal-line">
                  <Image
                    src="/images/ambiance-spices.jpg"
                    alt="Whole saffron threads, cardamom, star anise, and dried chillies in brass bowls"
                    fill
                    sizes="(max-width: 1024px) 50vw, 30vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </motion.div>

            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.25 }}
              className="lg:col-span-5 lg:pl-4"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-saffron">
                04 / Dastarkhwan Spirit
              </p>
              <blockquote className="mt-6 font-serif text-[clamp(2rem,3.6vw,3.1rem)] italic font-medium leading-[1.15] text-cream">
                “Hospitality begins the moment the aroma reaches your table.”
              </blockquote>
              <p className="mt-6 text-sm leading-relaxed text-cream/70 sm:text-base">
                Every spice roasted in-house each morning. Every kebab kissed by
                real acacia charcoal. Designed as a complete modern dining flow
                — from the QR code at the table to the live kitchen display and
                cashier desk.
              </p>

              <div className="mt-8 space-y-3 border-t border-charcoal-line pt-6 text-sm text-cream/80">
                <p className="flex items-center gap-3">
                  <Clock className="h-4 w-4 text-saffron" aria-hidden="true" />
                  <span>Open daily · 12:00 PM – 1:00 AM</span>
                </p>
                <p className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-saffron" aria-hidden="true" />
                  <span>Clifton Block 4, Karachi · Demo Experience</span>
                </p>
              </div>

              <div className="mt-9 flex flex-wrap gap-3">
                <Link
                  href="/menu/1"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-saffron px-7 text-sm font-semibold text-charcoal transition-colors hover:bg-cream"
                >
                  Start your order
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-[48px] items-center rounded-full border border-cream/25 px-6 text-sm font-semibold text-cream transition-colors hover:border-cream hover:bg-charcoal-soft"
                >
                  Staff portals
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Charcoal Footer */}
      <footer className="border-t border-charcoal-line bg-charcoal text-cream">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <BrandWordmark href="/" tone="light" size="lg" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-cream/65">
              A portfolio-grade restaurant ordering platform combining heritage
              Pakistani flavor with realtime kitchen, waiter, cashier, and admin
              workflows.
            </p>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron">
              Guest
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-cream/75">
              <li>
                <Link href="/menu/1" className="hover:text-cream">
                  Table 1 Menu
                </Link>
              </li>
              <li>
                <Link href="/menu/2" className="hover:text-cream">
                  Table 2 Menu
                </Link>
              </li>
              <li>
                <a href="#featured" className="hover:text-cream">
                  Signature Plates
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-cream">
                  How It Works
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-saffron">
              Staff &amp; Operations
            </h3>
            <ul className="mt-4 grid grid-cols-2 gap-2.5 text-sm text-cream/75">
              <li>
                <Link href="/login" className="hover:text-cream">
                  Staff Login
                </Link>
              </li>
              <li>
                <Link href="/kitchen" className="hover:text-cream">
                  Kitchen Display
                </Link>
              </li>
              <li>
                <Link href="/waiter" className="hover:text-cream">
                  Waiter Board
                </Link>
              </li>
              <li>
                <Link href="/cashier" className="hover:text-cream">
                  Cashier Desk
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-cream">
                  Admin Studio
                </Link>
              </li>
              <li>
                <Link href="/admin/qr-print" className="hover:text-cream">
                  Printable QRs
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-charcoal-line">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-5 py-5 text-xs text-cream/50 sm:flex-row sm:px-8">
            <p>© {new Date().getFullYear()} Noshistan. Demo restaurant experience.</p>
            <p>Good food, made fresh.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
