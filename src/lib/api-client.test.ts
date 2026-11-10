import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiFetch } from "./api-client";

function mockFetch(status: number, body: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: status >= 200 && status < 300,
      status,
      statusText: "",
      json: async () => body,
    }),
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("apiFetch", () => {
  it("returns data on success", async () => {
    mockFetch(200, { success: true, data: { status: "ok" } });
    await expect(apiFetch("/health")).resolves.toEqual({ status: "ok" });
  });

  it("throws ApiError with backend error code", async () => {
    mockFetch(404, { success: false, error: { code: "NOT_FOUND", message: "Route not found" } });
    await expect(apiFetch("/nope")).rejects.toMatchObject({
      name: "ApiError",
      status: 404,
      code: "NOT_FOUND",
    });
    await expect(apiFetch("/nope")).rejects.toBeInstanceOf(ApiError);
  });
});