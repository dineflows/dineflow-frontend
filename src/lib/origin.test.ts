import { describe, expect, it } from "vitest";
import { isAllowedRequest, type OriginCheckInput } from "./origin";

const base: OriginCheckInput = {
  method: "POST",
  origin: "https://app.example.com",
  secFetchSite: "same-origin",
  host: "app.example.com",
};
const check = (overrides: Partial<OriginCheckInput>) =>
  isAllowedRequest({ ...base, ...overrides });

describe("isAllowedRequest", () => {
  it("lets reads through whatever the origin", () => {
    for (const method of ["GET", "HEAD", "OPTIONS"]) {
      expect(check({ method, origin: "https://evil.example" })).toBe(true);
    }
  });

  it("allows our own site to change data", () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"])
      expect(check({ method })).toBe(true);
  });

  it("blocks other sites", () => {
    expect(check({ origin: "https://evil.example" })).toBe(false);
    expect(check({ origin: "https://app.example.com.evil.example" })).toBe(
      false,
    );
    expect(check({ origin: "http://app.example.com:8080" })).toBe(false);
  });

  it("blocks opaque and malformed origins", () => {
    expect(check({ origin: "null" })).toBe(false);
    expect(check({ origin: "not a url" })).toBe(false);
  });

  it("allows extra origins from the allow list", () => {
    const allowedOrigins = ["https://pos.restaurant.lk/"];
    expect(
      check({
        origin: "https://pos.restaurant.lk",
        host: "app.example.com",
        allowedOrigins,
      }),
    ).toBe(true);
    expect(
      check({
        origin: "https://other.lk",
        host: "app.example.com",
        allowedOrigins,
      }),
    ).toBe(false);
  });

  it("handles requests without an Origin header", () => {
    expect(check({ origin: null, secFetchSite: "cross-site" })).toBe(false);
    expect(check({ origin: null, secFetchSite: "same-site" })).toBe(false);
    expect(check({ origin: null, secFetchSite: "same-origin" })).toBe(true);
    expect(check({ origin: null, secFetchSite: "none" })).toBe(true);
    expect(check({ origin: null, secFetchSite: null })).toBe(true); // curl, Postman, server to server
  });
});
