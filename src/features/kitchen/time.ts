import type { Ticket } from "@/types/kitchen";

export type Urgency = "ok" | "warn" | "late";

/** Seconds a ticket has been waiting. Frozen at the moment the food was ready. */
export function ticketElapsedSeconds(
  t: Pick<Ticket, "status" | "created_at" | "ready_at">,
  nowMs: number,
): number {
  const end =
    (t.status === "ready" || t.status === "served") && t.ready_at
      ? Date.parse(t.ready_at)
      : nowMs;
  return Math.max(0, Math.floor((end - Date.parse(t.created_at)) / 1000));
}

/** ok: under 75% of the target time, warn: 75-100%, late: over the target. */
export function urgencyOf(
  elapsedSeconds: number,
  targetMinutes: number,
): Urgency {
  const target = targetMinutes * 60;
  if (elapsedSeconds > target) return "late";
  if (elapsedSeconds >= target * 0.75) return "warn";
  return "ok";
}

export function delayedMinutes(
  elapsedSeconds: number,
  targetMinutes: number,
): number {
  return Math.max(0, Math.floor((elapsedSeconds - targetMinutes * 60) / 60));
}

/** 725 -> "12:05" */
export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
