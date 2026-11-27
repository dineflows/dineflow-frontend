import type {
  PlanLimits,
  SubscriptionStatus,
  Usage,
} from "@/types/subscription";

export type MeterState = "unlimited" | "ok" | "warn" | "full";

export const RESOURCES: {
  limit: keyof PlanLimits;
  used: keyof Usage;
  label: string;
  unit: string;
}[] = [
  { limit: "branches", used: "branches", label: "Branches", unit: "branches" },
  { limit: "users", used: "users", label: "Active users", unit: "users" },
  { limit: "tables", used: "tables", label: "Tables", unit: "tables" },
  {
    limit: "menu_items",
    used: "menu_items",
    label: "Menu items",
    unit: "menu items",
  },
  {
    limit: "orders_per_month",
    used: "orders_this_month",
    label: "Orders this month",
    unit: "orders per month",
  },
];

export function usagePercent(
  used: number,
  limit: number | null,
): number | null {
  if (limit === null) return null;
  if (limit <= 0) return used > 0 ? 100 : 0;
  return Math.min(100, Math.round((used / limit) * 100));
}

/** full: at or over the limit (new records are refused), warn: 80% or more. */
export function meterState(used: number, limit: number | null): MeterState {
  if (limit === null) return "unlimited";
  if (used >= limit) return "full";
  if (used >= limit * 0.8) return "warn";
  return "ok";
}

export const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  default: "Default plan",
  trialing: "Trial",
  active: "Active",
  past_due: "Payment overdue",
  cancelled: "Cancelled",
};

export function limitText(limit: number | null, unit: string): string {
  return limit === null
    ? `Unlimited ${unit}`
    : `Up to ${limit.toLocaleString()} ${unit}`;
}
