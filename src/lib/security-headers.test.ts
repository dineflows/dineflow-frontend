import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, securityHeaders } from "./security-headers";

describe("contentSecurityPolicy", () => {
  it("never allows framing, plugins or foreign scripts", () => {
    const csp = contentSecurityPolicy(false);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("script-src 'self' 'unsafe-inline'");
    expect(csp).not.toContain("unsafe-eval");
    expect(csp).not.toMatch(/https?:\/\//);
  });

  it("only allows eval in development", () => {
    expect(contentSecurityPolicy(true)).toContain("'unsafe-eval'");
  });

  it("lets pages load images from the API proxy and from blobs", () => {
    expect(contentSecurityPolicy(false)).toContain(
      "img-src 'self' data: blob:",
    );
  });
});

describe("securityHeaders", () => {
  const find = (headers: ReturnType<typeof securityHeaders>, key: string) =>
    headers.find((h) => h.key === key);

  it("reports first and enforces on request", () => {
    const reportOnly = securityHeaders({ isDev: false, enforceCsp: false });
    expect(
      find(reportOnly, "Content-Security-Policy-Report-Only"),
    ).toBeDefined();
    expect(find(reportOnly, "Content-Security-Policy")).toBeUndefined();

    const enforced = securityHeaders({ isDev: false, enforceCsp: true });
    expect(find(enforced, "Content-Security-Policy")).toBeDefined();
    expect(
      find(enforced, "Content-Security-Policy-Report-Only"),
    ).toBeUndefined();
  });

  it("always sends the basic protections", () => {
    const headers = securityHeaders({ isDev: false, enforceCsp: false });
    for (const key of [
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Strict-Transport-Security",
    ]) {
      expect(find(headers, key)).toBeDefined();
    }
  });
});
