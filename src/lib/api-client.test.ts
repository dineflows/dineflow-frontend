import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, SESSION_EXPIRED_EVENT, apiFetch } from "./api-client";

type Mock = { status: number; body?: unknown };

function mockFetch(...responses: Mock[]) {
  const fn = vi.fn();
  for (const response of responses) {
    fn.mockResolvedValueOnce({
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      statusText: "",
      json: async () => response.body,
    });
  }
  vi.stubGlobal("fetch", fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe("apiFetch", () => {
  it("returns data on success", async () => {
    mockFetch({ status: 200, body: { success: true, data: { status: "ok" } } });
    await expect(apiFetch("/health")).resolves.toEqual({ status: "ok" });
  });

  it("returns undefined for 204", async () => {
    mockFetch({ status: 204 });
    await expect(apiFetch("/x", { method: "DELETE" })).resolves.toBeUndefined();
  });

  it("throws ApiError with the backend error code", async () => {
    mockFetch({
      status: 404,
      body: { success: false, error: { code: "NOT_FOUND", message: "Route not found" } },
    });
    await expect(apiFetch("/nope")).rejects.toMatchObject({ status: 404, code: "NOT_FOUND" });
  });

  it("refreshes once on 401 and retries", async () => {
    const fn = mockFetch(
      { status: 401, body: { success: false, error: { code: "UNAUTHORIZED", message: "expired" } } },
      { status: 200, body: { success: true, data: { user: {} } } },
      { status: 200, body: { success: true, data: { ok: true } } },
    );
    await expect(apiFetch("/orders")).resolves.toEqual({ ok: true });
    expect(fn).toHaveBeenCalledTimes(3);
    expect(fn.mock.calls[1][0]).toBe("/api/auth/refresh");
  });

  it("signals session expiry when refresh fails", async () => {
    mockFetch(
      { status: 401, body: { success: false, error: { code: "UNAUTHORIZED", message: "expired" } } },
      { status: 401, body: { success: false, error: { code: "UNAUTHORIZED", message: "gone" } } },
    );
    const onExpired = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    await expect(apiFetch("/orders")).rejects.toBeInstanceOf(ApiError);
    expect(onExpired).toHaveBeenCalledTimes(1);
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  });

  it("does not expire the session when refresh is temporarily unavailable", async () => {
    mockFetch(
      { status: 401, body: { success: false, error: { code: "UNAUTHORIZED", message: "expired" } } },
      { status: 502, body: { success: false, error: { code: "BACKEND_UNAVAILABLE", message: "offline" } } },
    );
    const onExpired = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    await expect(apiFetch("/orders")).rejects.toMatchObject({ status: 502, code: "SESSION_REFRESH_FAILED" });
    expect(onExpired).not.toHaveBeenCalled();
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  });

  it("signals expiry if the retried request is still unauthorized", async () => {
    mockFetch(
      { status: 401, body: { success: false, error: { code: "UNAUTHORIZED", message: "expired" } } },
      { status: 200, body: { success: true, data: { user: {} } } },
      { status: 401, body: { success: false, error: { code: "UNAUTHORIZED", message: "gone" } } },
    );
    const onExpired = vi.fn();
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    await expect(apiFetch("/orders")).rejects.toBeInstanceOf(ApiError);
    expect(onExpired).toHaveBeenCalledOnce();
    window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  });
});
