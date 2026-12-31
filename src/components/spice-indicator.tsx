import { Flame } from "lucide-react";

const spiceLabels = ["Mild", "Warm", "Medium", "Fiery"];

export function SpiceIndicator({
  level,
  showLabel = false,
}: {
  level: number;
  showLabel?: boolean;
}) {
  const clamped = Math.max(0, Math.min(3, level));
  if (clamped === 0) {
    return null;
  }

  return (
    <span
      className="inline-flex items-center gap-0.5 text-saffron-deep"
      title={`Spice level: ${spiceLabels[clamped]}`}
      aria-label={`Spice level: ${spiceLabels[clamped]}`}
    >
      {Array.from({ length: clamped }).map((_, index) => (
        <Flame
          key={index}
          className="h-3.5 w-3.5 fill-saffron text-saffron"
          aria-hidden="true"
        />
      ))}
      {showLabel ? (
        <span className="ml-1 text-[11px] font-medium uppercase tracking-[0.12em] text-ink-muted">
          {spiceLabels[clamped]}
        </span>
      ) : null}
    </span>
  );
}
