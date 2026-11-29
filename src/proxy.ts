import { NextResponse, type NextRequest } from "next/server";

import { isAllowedRequest } from "@/lib/origin";

const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

/** Blocks cross-site requests that change data through the cookie-authenticated BFF (CSRF). */
export function proxy(req: NextRequest) {
  const allowed = isAllowedRequest({
    method: req.method,
    origin: req.headers.get("origin"),
    secFetchSite: req.headers.get("sec-fetch-site"),
    host: req.headers.get("x-forwarded-host") ?? req.headers.get("host"),
    allowedOrigins,
  });
  if (allowed) return NextResponse.next();
  return NextResponse.json(
    {
      success: false,
      error: {
        code: "FORBIDDEN_ORIGIN",
        message: "Cross-site requests are not allowed.",
      },
    },
    { status: 403 },
  );
}

export const config = { matcher: ["/api/:path*"] };
