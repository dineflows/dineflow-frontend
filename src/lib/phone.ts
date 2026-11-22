const PHONE_RE = /^\+?[0-9]{7,15}$/;
const SEPARATORS = /[\s\-().]/g;

/** Same rules as the backend: separators are removed, 7-15 digits, optional leading +. */
export function normalizePhone(raw: string): string | null {
  const s = raw.trim().replace(SEPARATORS, "");
  return PHONE_RE.test(s) ? s : null;
}

/** Search box: a phone-like query is cleaned up so "077 123-4567" finds "0771234567". */
export function normalizeSearch(q: string): string {
  const t = q.trim();
  return /^[\d\s\-+().]+$/.test(t) ? t.replace(SEPARATORS, "") : t;
}