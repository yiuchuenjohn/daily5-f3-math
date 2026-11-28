const TIMEZONE = process.env.APP_TIMEZONE || "Asia/Hong_Kong";

/**
 * Returns YYYY-MM-DD in Hong Kong Time (UTC+8).
 * Supports positive or negative day offsets (e.g. -1 for yesterday).
 */
export function getHktDateKey(offsetDays = 0): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function formatHktDisplayDate(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIMEZONE,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(dt);
}
