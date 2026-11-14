import { NextResponse } from "next/server";
import { callBackend, errorEnvelope, respond } from "@/lib/server/backend";
import { clientIp } from "@/lib/server/client-ip";
import { isSessionPayload, setSessionCookies } from "@/lib/server/session-cookies";

export async function POST(req: Request) {
  const result = await callBackend("/auth/login", {
    method: "POST",
    body: await req.text(),
    clientIp: clientIp(req),
  });
  if (result.status !== 200 || !result.json?.success) return respond(result);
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
