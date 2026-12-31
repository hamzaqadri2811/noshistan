import Link from "next/link";

type BrandWordmarkProps = {
  href?: string;
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
};

export function BrandWordmark({
  href = "/",
  tone = "dark",
  size = "md",
}: BrandWordmarkProps) {
  const colorClass = tone === "light" ? "text-cream" : "text-charcoal";
  const sizeClass =
    size === "sm"
      ? "text-sm tracking-[0.22em]"
      : size === "lg"
        ? "text-2xl tracking-[0.2em]"
        : "text-base tracking-[0.22em]";

  const inner = (
    <span className={`inline-flex items-center gap-2 font-sans font-semibold uppercase ${sizeClass} ${colorClass}`}>
      <span
        aria-hidden="true"
        className="inline-block h-2 w-2 rounded-full bg-saffron"
      />
      <span>Noshistan</span>
    </span>
  );

  if (!href) {
    return inner;
  }

  return (
    <Link href={href} className="inline-flex min-h-[44px] items-center rounded-full px-1">
      {inner}
    </Link>
  );
}
