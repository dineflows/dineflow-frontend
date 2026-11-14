import { callBackend } from "@/lib/server/backend";
import { clientIp } from "@/lib/server/client-ip";
import { clearSessionCookies, getRefreshToken } from "@/lib/server/session-cookies";

export async function POST(req: Request) {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    await callBackend("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
      clientIp: clientIp(req),
    });
  }
  await clearSessionCookies();
  return new Response(null, { status: 204 });
}
