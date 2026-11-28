export type OriginCheckInput = {
  method: string;
  origin: string | null;
  secFetchSite: string | null;
  /** The host the browser used (x-forwarded-host first, then host). */
  host: string | null;
  /** Extra origins that may call the API, for example a custom domain. */
  allowedOrigins?: string[];
};

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF guard for cookie-authenticated requests. Anything that changes data must come from our own site.
 * Browsers always send an Origin header on such requests, so a request without one is a script or a
 * tool, which cannot ride on someone else's cookies.
 */
export function isAllowedRequest(input: OriginCheckInput): boolean {
  if (SAFE_METHODS.has(input.method.toUpperCase())) return true;

  if (input.origin) {
    let origin: URL;
    try {
      origin = new URL(input.origin);
    } catch {
      return false; // includes the literal "null" sent by sandboxed pages
    }
    if (input.host && origin.host === input.host) return true;
    return (input.allowedOrigins ?? []).some(
      (allowed) => allowed.replace(/\/+$/, "") === origin.origin,
    );
  }

  if (input.secFetchSite)
    return (
      input.secFetchSite === "same-origin" || input.secFetchSite === "none"
    );
  return true;
}
