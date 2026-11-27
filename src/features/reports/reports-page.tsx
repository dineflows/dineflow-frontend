"use client";

import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCan } from "@/features/auth/can";
import { METHOD_LABEL } from "@/features/billing/methods";
import { useBranch } from "@/features/branches/branch-context";
import { formatClock } from "@/features/kitchen/time";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { ReportOverview } from "@/types/report";
import { getOverview, reportKeys } from "./api";
import { BarChart } from "./bar-chart";
import { downloadCsv, toCsv } from "./csv";
import {
  PRESETS,
  presetRange,
  rangeError,
  shortDay,
  todayIn,
  type Preset,
} from "./dates";

const TYPE_LABEL = { dine_in: "Dine-in", delivery: "Delivery" } as const;

function Kpi({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border p-4">
      <p className="text-xs uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3 rounded-lg border p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function exportDaily(data: ReportOverview) {
  downloadCsv(
    `sales-daily-${data.from}-${data.to}.csv`,
    toCsv(
      ["Date", "Orders", "Subtotal", "Discount", "Tax", "Total"],
      data.daily.map((d) => [
        d.day,
        d.orders,
        d.subtotal,
        d.discount,
        d.tax,
        d.total,
      ]),
    ),
  );
}

function exportItems(data: ReportOverview) {
  downloadCsv(
    `top-items-${data.from}-${data.to}.csv`,
    toCsv(
      ["Item", "Quantity", "Revenue"],
      data.top_items.map((i) => [i.name, i.quantity, i.revenue]),
    ),
  );
}

export function ReportsPage() {
  const { branch } = useBranch();
  const { can } = useCan();
  const branchId = branch?.id ?? "";
  const timezone = branch?.timezone;

  const [preset, setPreset] = useState<Preset | "custom">("last7");
  const [customRange, setCustomRange] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const range =
    preset === "custom"
      ? customRange
      : branchId
        ? presetRange(preset, todayIn(timezone))
        : null;

  const error = range ? rangeError(range.from, range.to) : null;
  const query = useQuery({
    queryKey: reportKeys.overview(branchId, range?.from ?? "", range?.to ?? ""),
    queryFn: () => getOverview(branchId, range!.from, range!.to),
    enabled: !!branchId && !!range && !error && can("report.view"),
    placeholderData: keepPreviousData,
  });

  if (!can("report.view")) {
    return (
      <p className="text-sm text-muted-foreground">
        You do not have permission to view reports.
      </p>
    );
  }

  const data = query.data;
  const money = (v: string) => formatMoney(v, data?.currency);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="text-sm text-muted-foreground">
          {branch?.name ?? "Loading branch..."}. Sales count completed orders,
          on the day they were closed.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        {PRESETS.map((p) => (
          <Button
            key={p.id}
            size="sm"
            variant={preset === p.id ? "default" : "outline"}
            onClick={() => setPreset(p.id)}
          >
            {p.label}
          </Button>
        ))}
        <div className="ml-auto flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="report-from" className="text-xs">
              From
            </Label>
            <Input
              id="report-from"
              type="date"
              className="h-8"
              value={range?.from ?? ""}
              onChange={(e) => {
                setPreset("custom");
                setCustomRange((r) => ({
                  from: e.target.value,
                  to: r?.to ?? range?.to ?? e.target.value,
                }));
              }}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="report-to" className="text-xs">
              To
            </Label>
            <Input
              id="report-to"
              type="date"
              className="h-8"
              value={range?.to ?? ""}
              onChange={(e) => {
                setPreset("custom");
                setCustomRange((r) => ({
                  from: r?.from ?? range?.from ?? e.target.value,
                  to: e.target.value,
                }));
              }}
            />
          </div>
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}

      {query.isLoading || !data ? (
        query.isError ? (
          <Button variant="outline" onClick={() => query.refetch()}>
            Could not load the report. Try again
          </Button>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
        )
      ) : (
        <div className={cn("space-y-6", query.isFetching && "opacity-70")}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Kpi
              label="Total sales"
              value={money(data.sales.total)}
              hint={`${data.sales.orders} completed orders`}
            />
            <Kpi
              label="Average order"
              value={money(data.sales.average_order)}
            />
            <Kpi
              label="Collected"
              value={money(data.payments.collected)}
              hint={
                data.payments.refund_count > 0
                  ? `after ${money(data.payments.refunded)} refunded`
                  : "payments minus refunds"
              }
            />
            <Kpi label="Discounts" value={money(data.sales.discount)} />
            <Kpi label="Tax" value={money(data.sales.tax)} />
            <Kpi
              label="Cancelled / open"
              value={`${data.cancelled.orders} / ${data.open_orders}`}
              hint={`cancelled worth ${money(data.cancelled.total)}`}
            />
          </div>

          {data.sales.orders === 0 && (
            <p className="text-sm text-muted-foreground">
              No completed orders in this period.
            </p>
          )}

          <Section
            title="Sales by day"
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => exportDaily(data)}
              >
                <Download className="size-4" /> CSV
              </Button>
            }
          >
            <BarChart
              ariaLabel="Total sales per day"
              data={data.daily.map((d) => ({
                label: shortDay(d.day),
                value: Number(d.total),
                tooltip: `${d.day}: ${money(d.total)} · ${d.orders} orders`,
              }))}
            />
          </Section>

          <Section title="Busy hours">
            <BarChart
              ariaLabel="Total sales per hour of the day"
              data={data.hourly.map((h) => ({
                label: String(h.hour),
                value: Number(h.total),
                tooltip: `${h.hour}:00 · ${money(h.total)} · ${h.orders} orders`,
              }))}
            />
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Payments by method">
              {data.payments.by_method.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No payments in this period.
                </p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.payments.by_method.map((m) => (
                    <li key={m.method} className="flex justify-between py-2">
                      <span>
                        {METHOD_LABEL[m.method]}{" "}
                        <span className="text-muted-foreground">
                          ({m.payments})
                        </span>
                      </span>
                      <span className="tabular-nums">{money(m.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Order types">
              {data.by_type.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No completed orders.
                </p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.by_type.map((t) => (
                    <li
                      key={t.order_type}
                      className="flex justify-between py-2"
                    >
                      <span>
                        {TYPE_LABEL[t.order_type]}{" "}
                        <span className="text-muted-foreground">
                          ({t.orders})
                        </span>
                      </span>
                      <span className="tabular-nums">{money(t.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          </div>

          <Section
            title="Top items"
            action={
              <Button
                size="sm"
                variant="outline"
                disabled={data.top_items.length === 0}
                onClick={() => exportItems(data)}
              >
                <Download className="size-4" /> CSV
              </Button>
            }
          >
            {data.top_items.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing sold in this period.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Qty</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.top_items.map((i) => (
                    <TableRow key={i.menu_item_id}>
                      <TableCell>{i.name}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {i.quantity}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {money(i.revenue)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <p className="text-xs text-muted-foreground">
              Revenue is before order-level discounts.
            </p>
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Staff">
              {data.staff.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No completed orders.
                </p>
              ) : (
                <ul className="divide-y text-sm">
                  {data.staff.map((s) => (
                    <li key={s.user_id} className="flex justify-between py-2">
                      <span>
                        {s.name}{" "}
                        <span className="text-muted-foreground">
                          ({s.orders} orders)
                        </span>
                      </span>
                      <span className="tabular-nums">{money(s.total)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>

            <Section title="Kitchen">
              {data.kitchen.tickets === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No finished tickets in this period.
                </p>
              ) : (
                <dl className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Tickets finished</dt>
                    <dd className="tabular-nums">{data.kitchen.tickets}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">
                      Average time to ready
                    </dt>
                    <dd className="tabular-nums">
                      {formatClock(data.kitchen.avg_seconds)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted-foreground">Later than target</dt>
                    <dd className="tabular-nums">
                      {data.kitchen.late_tickets} ({data.kitchen.late_percent}%)
                    </dd>
                  </div>
                </dl>
              )}
            </Section>
          </div>
        </div>
      )}
    </div>
  );
}
