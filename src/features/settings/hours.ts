import type { Hours, Interval } from "@/types/settings";

export const WEEKDAYS = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
] as const;

export const MAX_PERIODS = 3;
export const DEFAULT_PERIOD: Interval = { open: "09:00", close: "22:00" };
export const EXTRA_PERIOD: Interval = { open: "18:00", close: "22:00" };

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

export function validateHours(hours: Hours): Record<string, string> {
  const errors: Record<string, string> = {};

  for (const { key } of WEEKDAYS) {
    const periods = hours[key] ?? [];

    if (periods.length > MAX_PERIODS) {
      errors[key] = `At most ${MAX_PERIODS} opening periods per day`;
      continue;
    }

    let problem: string | null = null;

    for (const p of periods) {
      if (!HHMM.test(p.open) || !HHMM.test(p.close)) {
        problem = "Enter both times";
        break;
      }

      if (toMinutes(p.open) >= toMinutes(p.close)) {
        problem = "Closing time must be after opening time";
        break;
      }
    }

    if (!problem) {
      const sorted = [...periods].sort(
        (a, b) => toMinutes(a.open) - toMinutes(b.open),
      );

      for (let i = 1; i < sorted.length; i++) {
        if (toMinutes(sorted[i].open) < toMinutes(sorted[i - 1].close)) {
          problem = "Opening periods must not overlap";
          break;
        }
      }
    }

    if (problem) errors[key] = problem;
  }

  return errors;
}

export function cleanHours(hours: Hours): Hours {
  const out: Hours = {};

  for (const { key } of WEEKDAYS) {
    const periods = hours[key] ?? [];
    if (periods.length > 0) {
      out[key] = periods.map((p) => ({
        open: p.open,
        close: p.close,
      }));
    }
  }

  return out;
}

export function sameHours(a: Hours, b: Hours): boolean {
  return JSON.stringify(cleanHours(a)) === JSON.stringify(cleanHours(b));
}
