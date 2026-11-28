import { expect, test } from "@playwright/test";
import { PASSWORD, WEB } from "./helpers";

test("the app refuses cross-site requests that change data", async ({
  request,
}) => {
  const evil = await request.post(`${WEB}/api/auth/login`, {
    data: { email: "someone@example.com", password: PASSWORD },
    headers: { Origin: "https://evil.example" },
  });
  expect(evil.status()).toBe(403);
  expect((await evil.json()).error.code).toBe("FORBIDDEN_ORIGIN");
});

test("the API proxy needs a session", async ({ request }) => {
  const response = await request.get(
    `${WEB}/api/v1/orders?branch_id=00000000-0000-0000-0000-000000000000`,
  );
  expect(response.status()).toBe(401);
});

test("security headers are sent", async ({ request }) => {
  const response = await request.get(`${WEB}/login`);
  const headers = response.headers();
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(
    headers["content-security-policy"] ??
      headers["content-security-policy-report-only"],
  ).toContain("frame-ancestors 'none'");
});
