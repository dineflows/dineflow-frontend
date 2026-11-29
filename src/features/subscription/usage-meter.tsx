import { cn } from "@/lib/utils";
import { meterState, usagePercent } from "./usage";

type Props = {
  label: string;
  used: number;
  limit: number | null;
  unit: string;
};

const BAR = {
  unlimited: "bg-primary/40",
  ok: "bg-primary",
  warn: "bg-amber-500",
  full: "bg-red-600",
} as const;

export function UsageMeter({ label, used, limit, unit }: Props) {
  const state = meterState(used, limit);
  const percent = usagePercent(used, limit);

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium">{label}</span>
        <span className="tabular-nums text-muted-foreground">
          {used.toLocaleString()} /{" "}
          {limit === null ? "Unlimited" : limit.toLocaleString()}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={limit ?? undefined}
        aria-valuenow={used}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full", BAR[state])}
          style={{ width: `${percent ?? 12}%` }}
        />
      </div>
      {state === "full" && (
        <p className="text-xs text-red-600">
          Limit reached: no more {unit} can be added until you move to a bigger
          plan.
        </p>
      )}
      {state === "warn" && (
        <p className="text-xs text-amber-600">
          Almost at the limit for {unit}.
        </p>
      )}
    </div>
  );
}
