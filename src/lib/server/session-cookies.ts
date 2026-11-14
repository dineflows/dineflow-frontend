import "server-only";
import { cookies } from "next/headers";

export const ACCESS_COOKIE = "df_access";
export const REFRESH_COOKIE = "df_refresh";

const secure = process.env.NODE_ENV === "production";
const refreshMaxAge = Number(process.env.REFRESH_TOKEN_TTL_SECONDS ?? 604800);

export type SessionTokens = {
  access_token: string;
  access_expires_at: string;
  refresh_token: string;
};

export function isSessionPayload(value: unknown): value is SessionTokens & { user: unknown } {
  if (typeof value !== "object" || value === null) return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.access_token === "string" &&
    session.access_token.length > 0 &&
    typeof session.refresh_token === "string" &&
    session.refresh_token.length > 0 &&
    typeof session.access_expires_at === "string" &&
    Number.isFinite(Date.parse(session.access_expires_at)) &&
    typeof session.user === "object" &&
    session.user !== null
  );
}

export async function setSessionCookies(tokens: SessionTokens) {
  const jar = await cookies();
  const accessMaxAge = Math.max(
    0,
    Math.floor((Date.parse(tokens.access_expires_at) - Date.now()) / 1000),
  );
  jar.set(ACCESS_COOKIE, tokens.access_token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: accessMaxAge,
  });
  jar.set(REFRESH_COOKIE, tokens.refresh_token, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: refreshMaxAge,
  });
}

export async function clearSessionCookies() {
  const jar = await cookies();
  jar.set(ACCESS_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  jar.set(REFRESH_COOKIE, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/api/auth",
    maxAge: 0,
  });
}

export async function getAccessToken() {
  return (await cookies()).get(ACCESS_COOKIE)?.value;
}

export async function getRefreshToken() {
  return (await cookies()).get(REFRESH_COOKIE)?.value;
}
