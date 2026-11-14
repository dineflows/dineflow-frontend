import { callBackend, respond } from "@/lib/server/backend";
import { clientIp } from "@/lib/server/client-ip";

export async function POST(req: Request) {
  return respond(
    await callBackend("/auth/register", {
      method: "POST",
      body: await req.text(),
      clientIp: clientIp(req),
    }),
  );
}
