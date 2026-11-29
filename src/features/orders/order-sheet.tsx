"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useCan } from "@/features/auth/can";
import { useBranch } from "@/features/branches/branch-context";
import { confirmOrder } from "@/features/pos/api";
import { formatDateTime } from "@/lib/datetime";
import { errorMessage } from "@/lib/errors";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { OrderItemFull } from "@/types/order";
import { canVoidItems, orderActions, type OrderActionId } from "./actions";
import {
  cancelOrder,
  getOrderFull,
  invalidateOrders,
  orderKeys,
  setOrderStatus,
  voidOrderItem,
} from "./api";
import { ReasonDialog } from "./reason-dialog";
import { BillingSection } from "@/features/billing/billing-section";
import {
  ORDER_STATUS_LABEL,
  ORDER_STATUS_STYLE,
  PAYMENT_STATUS_LABEL,
  PAYMENT_STATUS_STYLE,
} from "./status";

type Props = { orderId: string | null; onOpenChange: (open: boolean) => void };

function Row({
  label,
  value,
  bold,
}: {
  label: string;
  value: string;
  bold?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex justify-between gap-3",
        bold && "border-t pt-2 text-base font-semibold",
      )}
    >
      <dt className={bold ? undefined : "text-muted-foreground"}>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function OrderSheet({ orderId, onOpenChange }: Props) {
  const { branch } = useBranch();
  const { can } = useCan();
  const queryClient = useQueryClient();
  const timeZone = branch?.timezone;

  const detail = useQuery({
    queryKey: orderKeys.detail(orderId ?? ""),
    queryFn: () => getOrderFull(orderId!),
    enabled: !!orderId,
    refetchInterval: orderId ? 15_000 : false,
  });
  const o = detail.data;

  const [cancelOpen, setCancelOpen] = useState(false);
  const [voiding, setVoiding] = useState<OrderItemFull | null>(null);
  const refresh = () => invalidateOrders(queryClient, branch?.id ?? "");

  const act = useMutation({
    mutationFn: (action: Exclude<OrderActionId, "cancel">) => {
      const id = orderId!;
      switch (action) {
        case "confirm":
          return confirmOrder(id);
        case "preparing":
          return setOrderStatus(id, "preparing");
        case "ready":
          return setOrderStatus(id, "ready");
        case "complete":
          return setOrderStatus(id, "completed");
      }
    },
    onSuccess: refresh,
    onError: (err) => {
      toast.error(errorMessage(err));
      refresh(); // somebody else may have moved the order already
    },
  });

  const cancel = useMutation({
    mutationFn: (reason: string) => cancelOrder(orderId!, reason),
    onSuccess: () => {
      toast.success("Order cancelled");
      setCancelOpen(false);
      refresh();
    },
  });

  const voidItem = useMutation({
    mutationFn: ({ item, reason }: { item: OrderItemFull; reason: string }) =>
      voidOrderItem(orderId!, item.id, reason),
    onSuccess: () => {
      toast.success("Item voided");
      setVoiding(null);
      refresh();
    },
  });

  const actions = o ? orderActions(o, can) : [];
  const activeItems = o?.items.filter((i) => i.status === "active").length ?? 0;
  const voidable = o ? canVoidItems(o.status, activeItems, can) : false;

  const rounds = new Map<number, OrderItemFull[]>();
  for (const it of o?.items ?? [])
    rounds.set(it.round, [...(rounds.get(it.round) ?? []), it]);
  const roundNumbers = [...rounds.keys()].sort((a, b) => a - b);

  const money = (v: string) => formatMoney(v, o?.currency);

  return (
    <Sheet open={!!orderId} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{o ? `Order ${o.order_number}` : "Order"}</SheetTitle>
          <SheetDescription>
            {o
              ? o.order_type === "dine_in"
                ? `Table ${o.table_number ?? "-"}`
                : `Delivery${o.customer_name ? ` · ${o.customer_name}` : ""}`
              : "Loading..."}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 px-4 pb-6">
          {detail.isLoading ? (
            <Skeleton className="h-64" />
          ) : detail.isError || !o ? (
            <Button variant="outline" onClick={() => detail.refetch()}>
              Could not load the order. Try again
            </Button>
          ) : (
            <>
              <section className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={cn(
                      "border-transparent",
                      ORDER_STATUS_STYLE[o.status],
                    )}
                  >
                    {ORDER_STATUS_LABEL[o.status]}
                  </Badge>
                  <Badge
                    className={cn(
                      "border-transparent",
                      PAYMENT_STATUS_STYLE[o.payment_status],
                    )}
                  >
                    {PAYMENT_STATUS_LABEL[o.payment_status]}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(o.created_at, timeZone)}
                  </span>
                </div>

                {actions.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {actions.map((a) => (
                        <Button
                          key={a.id}
                          variant={a.id === "cancel" ? "outline" : "default"}
                          className={
                            a.id === "cancel" ? "text-destructive" : undefined
                          }
                          disabled={!!a.disabledReason || act.isPending}
                          onClick={() =>
                            a.id === "cancel"
                              ? setCancelOpen(true)
                              : act.mutate(a.id)
                          }
                        >
                          {a.label}
                        </Button>
                      ))}
                    </div>
                    {actions.map((a) =>
                      a.disabledReason ? (
                        <p key={a.id} className="text-xs text-muted-foreground">
                          {a.label}: {a.disabledReason}.
                        </p>
                      ) : null,
                    )}
                  </div>
                )}
                {o.status === "cancelled" && o.cancel_reason && (
                  <p className="text-sm text-muted-foreground">
                    Cancelled: {o.cancel_reason}
                  </p>
                )}
              </section>

              {o.order_type === "delivery" && o.delivery_address && (
                <section className="space-y-1 rounded-md border p-3 text-sm">
                  <h3 className="font-medium">Deliver to</h3>
                  <p>{o.delivery_address.customer_name}</p>
                  <p className="text-muted-foreground">
                    {o.delivery_address.phone}
                  </p>
                  <p>
                    {[
                      o.delivery_address.line1,
                      o.delivery_address.line2,
                      o.delivery_address.city,
                      o.delivery_address.postal_code,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                  {o.delivery_address.instructions && (
                    <p className="text-xs italic text-muted-foreground">
                      {o.delivery_address.instructions}
                    </p>
                  )}
                </section>
              )}

              {o.notes && (
                <p className="rounded-md bg-muted p-3 text-sm">
                  Note: {o.notes}
                </p>
              )}

              <section className="space-y-3">
                <h3 className="font-medium">Items</h3>
                {roundNumbers.map((round) => (
                  <div key={round} className="space-y-1">
                    {roundNumbers.length > 1 && (
                      <h4 className="text-xs font-medium uppercase text-muted-foreground">
                        Round {round}
                      </h4>
                    )}
                    <ul className="divide-y rounded-md border">
                      {rounds.get(round)!.map((it) => (
                        <li
                          key={it.id}
                          className="flex items-start justify-between gap-3 p-3 text-sm"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div
                              className={cn(
                                it.status === "voided" &&
                                  "text-muted-foreground line-through",
                              )}
                            >
                              <p className="font-medium">
                                {it.quantity} × {it.name}
                                {it.variant_name ? ` (${it.variant_name})` : ""}
                              </p>
                              {it.add_ons.length > 0 && (
                                <p className="text-xs">
                                  + {it.add_ons.map((a) => a.name).join(", ")}
                                </p>
                              )}
                              {it.notes && (
                                <p className="text-xs italic">“{it.notes}”</p>
                              )}
                            </div>
                            {it.status === "voided" && it.voided_reason && (
                              <p className="text-xs text-muted-foreground">
                                Voided: {it.voided_reason}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={cn(
                                it.status === "voided" &&
                                  "text-muted-foreground line-through",
                              )}
                            >
                              {money(it.line_total)}
                            </span>
                            {voidable && it.status === "active" && (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-destructive"
                                onClick={() => setVoiding(it)}
                              >
                                Void
                              </Button>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>

              <dl className="space-y-1 text-sm">
                <Row label="Subtotal" value={money(o.subtotal)} />
                {Number(o.discount) > 0 && (
                  <Row label="Discount" value={`- ${money(o.discount)}`} />
                )}
                {o.tax_lines.map((t) => (
                  <Row
                    key={t.name}
                    label={`${t.name} ${t.rate_percent}%${t.is_inclusive ? " (included)" : ""}`}
                    value={money(t.amount)}
                  />
                ))}
                <Row label="Total" value={money(o.total)} bold />
              </dl>

              <BillingSection order={o} />

              <section className="space-y-2">
                <h3 className="font-medium">History</h3>
                <ol className="space-y-1 text-sm">
                  {o.history.map((h, i) => (
                    <li key={i} className="flex justify-between gap-3">
                      <span>
                        {ORDER_STATUS_LABEL[h.to_status]}
                        {h.reason ? ` · ${h.reason}` : ""}
                      </span>
                      <span className="shrink-0 text-muted-foreground">
                        {formatDateTime(h.created_at, timeZone)}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            </>
          )}
        </div>

        <ReasonDialog
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          title="Cancel this order?"
          description="The table is freed and the kitchen is told. Cancelled orders cannot be reopened."
          confirmLabel="Cancel order"
          pending={cancel.isPending}
          error={cancel.error ? errorMessage(cancel.error) : null}
          onConfirm={(reason) => cancel.mutate(reason)}
        />
        <ReasonDialog
          open={!!voiding}
          onOpenChange={(open) => !open && setVoiding(null)}
          title={`Void ${voiding?.name ?? "item"}?`}
          description="The item is removed from the bill and the kitchen is told. The last item cannot be voided: cancel the order instead."
          confirmLabel="Void item"
          pending={voidItem.isPending}
          error={voidItem.error ? errorMessage(voidItem.error) : null}
          onConfirm={(reason) =>
            voiding && voidItem.mutate({ item: voiding, reason })
          }
        />
      </SheetContent>
    </Sheet>
  );
}
