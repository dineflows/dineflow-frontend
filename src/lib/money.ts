const MONEY_RE = /^\d{1,8}(\.\d{1,2})?$/;

/** "950", "950.5" and "950.50" are valid; negatives, 3 decimals and text are not. */
export function isValidMoney(value: string): boolean {
  return MONEY_RE.test(value.trim());
}

/** For comparing typed input with server values: "1100" equals "1100.00". Not for arithmetic. */
export function canonicalMoney(value: string): string {
  const v = value.trim();
  return isValidMoney(v) ? Number(v).toFixed(2) : v;
}

/** Display only. Prices stay strings everywhere else, never use float maths on money. */
export function formatMoney(amount: string, currency?: string): string {
  if (!currency) return amount;
  const n = Number(amount);
  if (!Number.isFinite(n)) return amount;
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(n);
  } catch {
    return `${currency} ${amount}`;
  }
}
/** "1500.50" -> 150050. Returns null for anything that is not a plain amount. No float maths. */
export function toCents(value: string): number | null {
  const m = /^(\d{1,10})(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

export function fromCents(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/** One person's share when splitting a bill equally, rounded up so nothing is left over. */
export function splitShare(balanceCents: number, people: number): number {
  if (people <= 1) return balanceCents;
  return Math.min(balanceCents, Math.ceil(balanceCents / people));
}

/** "1,400.00" for receipts (no currency symbol). */
export function formatPlain(amount: string): string {
  const n = Number(amount);
  if (!Number.isFinite(n)) return amount;
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}
