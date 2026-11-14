import "server-only";
import { NextResponse } from "next/server";

export const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8080";

export type Envelope = {
  success: boolean;
  data?: unknown;
  error?: { code: string; message: string; details?: unknown; request_id?: string };
};

export type BackendResult = { status: number; json: Envelope | null };

export function errorEnvelope(code: string, message: string): Envelope {
  return { success: false, error: { code, message } };
}

type CallInit = { method?: string; body?: string; token?: string; clientIp?: string };

export async function callBackend(path: string, init: CallInit = {}): Promise<BackendResult> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (init.body !== undefined) headers["Content-Type"] = "application/json";
  if (init.token) headers.Authorization = `Bearer ${init.token}`;
  if (init.clientIp) headers["X-Forwarded-For"] = init.clientIp;

  try {
    const res = await fetch(`${BACKEND_URL}/api/v1${path}`, {
      method: init.method ?? "GET",
      headers,
      body: init.body,
      cache: "no-store",
    });
    const json = (await res.json().catch(() => null)) as Envelope | null;
    return { status: res.status, json };
  } catch {
    return {
      status: 502,
      json: errorEnvelope("BACKEND_UNAVAILABLE", "The server is temporarily unavailable."),
    };
  }
}

export function respond({ status, json }: BackendResult) {
  return NextResponse.json(
    json ?? errorEnvelope("UPSTREAM_ERROR", "Unexpected response from the server."),
    { status },
  );
}
