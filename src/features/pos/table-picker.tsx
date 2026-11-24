"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { STATUS_LABEL, STATUS_STYLE } from "@/features/tables/status";
import type { OrderSummary } from "@/types/order";
import type { RestaurantTable } from "@/types/table";

type Props = {
  tables: RestaurantTable[];
  openOrders: Map<string, OrderSummary>;
  loading: boolean;
  currency?: string;
  onSelect: (tableId: string) => void;
};

export function TablePicker({
  tables,
  openOrders,
  loading,
  currency,
  onSelect,
}: Props) {
  if (loading) {
    return (
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }
  const usable = tables.filter((t) => t.is_active);
  if (usable.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        There are no tables in this branch yet. Add some in Tables.
      </p>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {usable.map((t) => {
        const order = openOrders.get(t.id);
        const blocked = t.status === "cleaning";
        return (
          <button
            key={t.id}
            type="button"
            disabled={blocked}
            onClick={() => onSelect(t.id)}
            className={cn(
              "rounded-lg border p-3 text-left transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50",
              order && "border-primary/40",
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-lg font-semibold">{t.table_number}</span>
              <span
                className={cn(
                  "rounded px-1.5 py-0.5 text-xs",
                  STATUS_STYLE[t.status],
                )}
              >
                {STATUS_LABEL[t.status]}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {t.capacity} seats
            </p>
            {order ? (
              <p className="mt-2 text-xs">
                #{order.order_number.split("-")[1]} ·{" "}
                {formatMoney(order.total, currency)}
              </p>
            ) : blocked ? (
              <p className="mt-2 text-xs text-muted-foreground">
                Being cleaned
              </p>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
