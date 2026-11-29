import type { NextRequest } from "next/server";
import { BACKEND_URL, errorEnvelope } from "@/lib/server/backend";
import { clientIp } from "@/lib/server/client-ip";
import { getAccessToken } from "@/lib/server/session-cookies";

/**
 * Server-Sent Events proxy. The browser's EventSource sends the httpOnly cookie; this adds the
 * Bearer token and streams the backend's response straight through. Aborting the request
 * (tab closed) aborts the upstream connection too, so the backend frees its subscription.
 */
export async function GET(req: NextRequest) {
  const token = await getAccessToken();
  if (!token) {
    return Response.json(errorEnvelope("UNAUTHORIZED", "Sign in again."), {
      status: 401,
    });
  }

  const url = new URL(`${BACKEND_URL}/api/v1/stream`);
  url.search = req.nextUrl.search;
  const headers = new Headers({
    Accept: "text/event-stream",
    Authorization: `Bearer ${token}`,
  });
  const ip = clientIp(req);
  if (ip) headers.set("X-Forwarded-For", ip);

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      headers,
      cache: "no-store",
      signal: req.signal,
    });
  } catch {
    return Response.json(
      errorEnvelope("BACKEND_UNAVAILABLE", "Live updates are unavailable."),
      { status: 502 },
    );
  }

  if (!upstream.ok || !upstream.body) {
    // Pass the JSON error through unchanged (a 401 makes the client refresh its session).
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type":
          upstream.headers.get("content-type") ?? "application/json",
      },
    });
  }
  return new Response(upstream.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
