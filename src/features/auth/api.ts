import { apiFetch, authFetch } from "@/lib/api-client";
import type { RegisterInput, RegisterResult, SessionUser } from "@/types/auth";

export const SESSION_KEY = ["session"] as const;

export const fetchMe = () => apiFetch<SessionUser>("/auth/me");

export const login = (input: { email: string; password: string }) =>
  authFetch<{ user: SessionUser }>("/login", { method: "POST", body: JSON.stringify(input) });

export const register = (input: RegisterInput) =>
  authFetch<RegisterResult>("/register", { method: "POST", body: JSON.stringify(input) });

export const logout = () => authFetch<void>("/logout", { method: "POST" });
