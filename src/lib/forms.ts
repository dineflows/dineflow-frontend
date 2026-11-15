import type { z } from "zod";
import { ApiError } from "./api-client";

export function safeNext(next: string | null): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/";
  return next;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export function apiFieldErrors(err: unknown): Record<string, string> {
  if (!(err instanceof ApiError) || err.code !== "VALIDATION_FAILED" || !Array.isArray(err.details)) {
    return {};
  }
  const out: Record<string, string> = {};
  const details: unknown[] = err.details;
  for (const detail of details) {
    if (typeof detail !== "object" || detail === null) continue;
    if (!("field" in detail)) continue;
    const field = detail.field;
    if (typeof field === "string" && !out[field]) out[field] = "Please check this value";
  }
  return out;
}
