type RefreshResult = { ok: true } | { ok: false; expired: boolean; status: number };

let inflight: Promise<RefreshResult> | null = null;

async function callRefresh(): Promise<RefreshResult> {
  const res = await fetch("/api/auth/refresh", { method: "POST", cache: "no-store" });
  if (res.ok) return { ok: true };
  return { ok: false, expired: res.status === 401 || res.status === 403, status: res.status };
}

export function refreshSession(): Promise<RefreshResult> {
  if (inflight) return inflight;

  const run: Promise<RefreshResult> =
    typeof navigator !== "undefined" && "locks" in navigator
      ? navigator.locks
          .request<Promise<RefreshResult>>("dineflow-refresh", callRefresh)
          .then((result) => result)
      : callRefresh();
  const pending = run.finally(() => {
    if (inflight === pending) inflight = null;
  });
  inflight = pending;
  return pending;
}
