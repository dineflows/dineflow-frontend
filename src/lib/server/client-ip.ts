export function clientIp(req: Request): string | undefined {
  const xff = req.headers.get("x-forwarded-for");
  if (!xff) return undefined;
  // The trusted edge proxy must append the real client IP as the last entry.
  const parts = xff.split(",").map((part) => part.trim()).filter(Boolean);
  return parts[parts.length - 1];
}
