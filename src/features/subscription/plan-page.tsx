"use client";

import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCan } from "@/features/auth/can";
import { formatDateTime } from "@/lib/datetime";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { getSubscription, subscriptionKeys } from "./api";
import { limitText, RESOURCES, STATUS_LABEL } from "./usage";
import { UsageMeter } from "./usage-meter";

export function PlanPage() {
  const { can } = useCan();
  const allowed = can("subscription.view");
  const query = useQuery({
    queryKey: subscriptionKeys.overview,
    queryFn: getSubscription,
    enabled: allowed,
  });

  if (!allowed) {
    return (
      <p className="text-sm text-muted-foreground">
        Only the owner can see the plan and usage.
      </p>
    );
  }
  if (query.isLoading) return <Skeleton className="h-64" />;
  if (query.isError || !query.data) {
    return (
      <Button variant="outline" onClick={() => query.refetch()}>
        Could not load the plan. Try again
      </Button>
    );
  }

  const {
    plan,
    status,
    current_period_end: periodEnd,
    usage,
    plans,
  } = query.data;
  const price =
    Number(plan.price) > 0
      ? `${formatMoney(plan.price, plan.currency)} / ${plan.billing_interval}`
      : "Free";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Plan &amp; usage</h1>
        <p className="text-sm text-muted-foreground">
          What your plan includes and how much you have used.
        </p>
      </div>

      <section className="space-y-2 rounded-lg border p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-medium">{plan.name}</h2>
          <Badge variant={status === "past_due" ? "destructive" : "secondary"}>
            {STATUS_LABEL[status]}
          </Badge>
        </div>
        <p className="text-2xl font-semibold">{price}</p>
        {plan.description && (
          <p className="text-sm text-muted-foreground">{plan.description}</p>
        )}
        {periodEnd && (
          <p className="text-sm text-muted-foreground">
            {status === "trialing" ? "Trial ends" : "Current period ends"}{" "}
            {formatDateTime(periodEnd)}
          </p>
        )}
        {status === "past_due" && (
          <p className="text-sm text-destructive">
            Your payment is overdue. Please contact us to keep your plan.
          </p>
        )}
      </section>

      <section className="space-y-4 rounded-lg border p-4">
        <h2 className="font-medium">Usage</h2>
        {RESOURCES.map((r) => (
          <UsageMeter
            key={r.limit}
            label={r.label}
            used={usage[r.used]}
            limit={plan.limits[r.limit]}
            unit={r.unit}
          />
        ))}
        <p className="text-xs text-muted-foreground">
          Orders start again from zero on the 1st of every month (UTC).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-medium">Plans</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((p) => {
            const current = p.code === plan.code;
            return (
              <div
                key={p.code}
                className={cn(
                  "space-y-2 rounded-lg border p-4",
                  current && "border-primary",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-medium">{p.name}</h3>
                  {current && <Badge>Current</Badge>}
                </div>
                <p className="text-lg font-semibold">
                  {Number(p.price) > 0
                    ? `${formatMoney(p.price, p.currency)} / ${p.billing_interval}`
                    : "Free"}
                </p>
                {p.description && (
                  <p className="text-sm text-muted-foreground">
                    {p.description}
                  </p>
                )}
                <ul className="space-y-0.5 text-sm">
                  {RESOURCES.map((r) => (
                    <li key={r.limit}>
                      {limitText(p.limits[r.limit], r.unit)}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <p className="text-sm text-muted-foreground">
          To change your plan, contact the DineFlow team.
        </p>
      </section>
    </div>
  );
}
