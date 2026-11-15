import { refreshSession } from "./auth-refresh";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";
const AUTH_BASE = "/api/auth";

export const SESSION_EXPIRED_EVENT = "dineflow:session-expired";

type SuccessBody<T> = { success: true; data: T };
type ErrorBody = {
  success: false;
  error: { code: string; message: string; details?: unknown; request_id?: string };
};

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(url: string, init: RequestInit): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const res = await fetch(url, { ...init, headers, cache: "no-store" });
  if (res.status === 204) return undefined as T;

  const body = (await res.json().catch(() => null)) as SuccessBody<T> | ErrorBody | null;
  if (!res.ok || !body || !body.success) {
    const err = body && !body.success ? body.error : undefined;
    throw new ApiError(
      res.status,
      err?.code ?? "UNKNOWN_ERROR",
      err?.message ?? (res.statusText || "Request failed"),
      err?.details,
      err?.request_id,
    );
  }
  return body.data;
}

function signalSessionExpired() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  opts: { retryOnUnauthorized?: boolean } = {},
): Promise<T> {
  const { retryOnUnauthorized = true } = opts;
  try {
    return await request<T>(`${API_BASE}${path}`, init);
  } catch (err) {
    if (!(err instanceof ApiError) || err.status !== 401 || !retryOnUnauthorized) throw err;
    const refresh = await refreshSession();
    if (!refresh.ok && refresh.expired) {
      signalSessionExpired();
      throw err;
    }
    if (!refresh.ok) {
      throw new ApiError(
        refresh.status,
        "SESSION_REFRESH_FAILED",
        "Your session could not be refreshed. Please try again.",
      );
    }

    try {
      return await request<T>(`${API_BASE}${path}`, init);
    } catch (retryError) {
      if (retryError instanceof ApiError && retryError.status === 401) signalSessionExpired();
      throw retryError;
    }
  }
}

export function authFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  return request<T>(`${AUTH_BASE}${path}`, init);
}
