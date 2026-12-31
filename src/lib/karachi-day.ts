export function getKarachiDayRange(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Karachi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const start = new Date(
    `${values.year}-${values.month}-${values.day}T00:00:00+05:00`,
  );

  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}
