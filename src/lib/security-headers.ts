export type Header = { key: string; value: string };

export function contentSecurityPolicy(isDev: boolean): string {
  // Next.js writes small inline scripts for hydration, hence 'unsafe-inline'. Development also needs eval.
  const scripts = [
    "'self'",
    "'unsafe-inline'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ];
  return [
    "default-src 'self'",
    `script-src ${scripts.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

/**
 * The CSP starts in report-only mode, so a mistake shows up as a console warning instead of a broken
 * page. Set CSP_ENFORCE=true once the console is clean.
 */
export function securityHeaders(opts: {
  isDev: boolean;
  enforceCsp: boolean;
}): Header[] {
  return [
    {
      key: opts.enforceCsp
        ? "Content-Security-Policy"
        : "Content-Security-Policy-Report-Only",
      value: contentSecurityPolicy(opts.isDev),
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=()",
    },
    {
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    },
  ];
}
