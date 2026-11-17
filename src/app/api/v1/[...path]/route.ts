import type { NextRequest } from "next/server";
import { BACKEND_URL, errorEnvelope } from "@/lib/server/backend";
import { clientIp } from "@/lib/server/client-ip";
import { getAccessToken } from "@/lib/server/session-cookies";

type Context = { params: Promise<{ path: string[] }> };

async function proxy(req: NextRequest, context: Context) {
  const { path } = await context.params;

  if (path[0] === "auth" && !(path.length === 2 && path[1] === "me")) {
    return Response.json(errorEnvelope("NOT_FOUND", "Route not found"), { status: 404 });
  }

  const url = new URL(`${BACKEND_URL}/api/v1/${path.map(encodeURIComponent).join("/")}`);
  url.search = req.nextUrl.search;

  const headers = new Headers({ Accept: "application/json" });
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  const ifNoneMatch = req.headers.get("if-none-match");
  if (ifNoneMatch) headers.set("If-None-Match", ifNoneMatch);
  const token = await getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const ip = clientIp(req);
  if (ip) headers.set("X-Forwarded-For", ip);

  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: req.method,
      headers,
      body: hasBody ? await req.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return Response.json(
      errorEnvelope("BACKEND_UNAVAILABLE", "The server is temporarily unavailable."),
      { status: 502 },
    );
  }

  const out = new Headers({
    "Content-Type": upstream.headers.get("content-type") ?? "application/json",
  });
  for (const name of ["cache-control", "etag"]) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  return new Response(upstream.status === 204 || upstream.status === 304 ? null : upstream.body, {
    status: upstream.status,
    headers: out,
  });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
