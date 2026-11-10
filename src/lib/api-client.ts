const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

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

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers },
    cache: "no-store",
  });

  const body = (await res.json().catch(() => null)) as SuccessBody<T> | ErrorBody | null;

  if (!res.ok || !body || !body.success) {
    const err = body && !body.success ? body.error : undefined;
    throw new ApiError(
      res.status,
      err?.code ?? "UNKNOWN_ERROR",
      err?.message ?? res.statusText ?? "Request failed",
      err?.details,
      err?.request_id,
    );
  }
  return body.data;
}