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
    return new Intl.NumberFormat(undefined, { style: "currency", currency }).format(n);
  } catch {
    return `${currency} ${amount}`;
  }
}