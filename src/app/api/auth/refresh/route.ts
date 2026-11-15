import { NextResponse } from "next/server";
import { callBackend, errorEnvelope, respond } from "@/lib/server/backend";
import { clientIp } from "@/lib/server/client-ip";
import {
  clearSessionCookies,
  getRefreshToken,
  isSessionPayload,
  setSessionCookies,
} from "@/lib/server/session-cookies";

export async function POST(req: Request) {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) {
    return NextResponse.json(errorEnvelope("UNAUTHORIZED", "No active session."), { status: 401 });
  }

  const result = await callBackend("/auth/refresh", {
    method: "POST",
    body: JSON.stringify({ refresh_token: refreshToken }),
    clientIp: clientIp(req),
  });
  if (result.status !== 200 || !result.json?.success) {
    if (result.status === 401 || result.status === 403) await clearSessionCookies();
    return respond(result);
  }
  if (!isSessionPayload(result.json.data)) {
    return respond({
      status: 502,
      json: errorEnvelope("UPSTREAM_ERROR", "Unexpected response from the server."),
    });
  }

  const { user, ...tokens } = result.json.data;
  await setSessionCookies(tokens);
  return NextResponse.json({ success: true, data: { user } });
}
