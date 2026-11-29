export type Preset = "today" | "yesterday" | "last7" | "last30" | "month";

export const PRESETS: { id: Preset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last7", label: "Last 7 days" },
  { id: "last30", label: "Last 30 days" },
  { id: "month", label: "This month" },
];

/** Today's date (YYYY-MM-DD) in the given time zone: the branch's day, not the browser's. */
export function todayIn(timeZone?: string, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export function presetRange(
  preset: Preset,
  today: string,
): { from: string; to: string } {
  switch (preset) {
    case "today":
      return { from: today, to: today };
    case "yesterday": {
      const y = addDays(today, -1);
      return { from: y, to: y };
    }
    case "last7":
      return { from: addDays(today, -6), to: today };
    case "last30":
      return { from: addDays(today, -29), to: today };
    case "month":
      return { from: `${today.slice(0, 8)}01`, to: today };
  }
}

/** A message when the range cannot be sent to the API, otherwise null. */
export function rangeError(from: string, to: string): string | null {
  const valid = (v: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
  if (!valid(from) || !valid(to)) return "Choose both dates";
  if (to < from) return "The end date is before the start date";
  if ((Date.parse(to) - Date.parse(from)) / 86_400_000 + 1 > 366)
    return "Choose at most 366 days";
  return null;
}

/** "2026-11-22" -> "11-22" */
export function shortDay(day: string): string {
  return day.slice(5);
}
