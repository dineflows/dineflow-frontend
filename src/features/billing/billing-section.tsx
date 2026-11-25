"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCan } from "@/features/auth/can";
import { useBranch } from "@/features/branches/branch-context";
import { invalidateOrders } from "@/features/orders/api";
import {
  isOpenStatus,
  PAYMENT_STATUS_LABEL,
  PAYMENT_STATUS_STYLE,
} from "@/features/orders/status";
import { formatTime } from "@/lib/datetime";
import { errorMessage } from "@/lib/errors";
import { formatMoney, toCents } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { OrderDetailFull, Payment } from "@/types/order";
import { billingKeys, getPayments, removeDiscount } from "./api";
import { DiscountDialog } from "./discount-dialog";
import { METHOD_LABEL } from "./methods";
import { PayDialog } from "./pay-dialog";
import { ReceiptDialog } from "./receipt-dialog";
import { refundable, RefundDialog } from "./refund-dialog";

export function BillingSection({ order }: { order: OrderDetailFull }) {
  const { can } = useCan();
  const { branch } = useBranch();
  const queryClient = useQueryClient();
  const [payOpen, setPayOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [refunding, setRefunding] = useState<Payment | null>(null);

  const payments = useQuery({
    queryKey: billingKeys.payments(order.id),
    queryFn: () => getPayments(order.id),
    refetchInterval: 15_000,
  });

  const open = isOpenStatus(order.status);
  const balanceCents = toCents(order.balance) ?? 0;
  const noMoneyTaken = (toCents(order.paid) ?? 0) === 0;
  const hasDiscount = (toCents(order.discount) ?? 0) > 0;

  const removal = useMutation({
    mutationFn: () => removeDiscount(order.id),
    onSuccess: () => {
      toast.success("Discount removed");
      invalidateOrders(queryClient, order.branch_id);
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const canPay = can("payment.process") && open && balanceCents > 0;
  const canDiscount = can("discount.apply") && open && noMoneyTaken;

  return (
    <section className="space-y-3 rounded-md border p-4">
      <div className="flex items-center justify-between">
        <h3 className="font-medium">Payment</h3>
        <Badge
          className={cn(
            "border-transparent",
            PAYMENT_STATUS_STYLE[order.payment_status],
          )}
        >
          {PAYMENT_STATUS_LABEL[order.payment_status]}
        </Badge>
      </div>

      <dl className="space-y-1 text-sm">
        <div className="flex justify-between">
          <dt className="text-muted-foreground">Paid</dt>
          <dd>{formatMoney(order.paid, order.currency)}</dd>
        </div>
        <div className="flex justify-between font-medium">
          <dt>Balance</dt>
          <dd>{formatMoney(order.balance, order.currency)}</dd>
        </div>
      </dl>

      <div className="flex flex-wrap gap-2">
        {canPay && (
          <Button onClick={() => setPayOpen(true)}>Take payment</Button>
        )}
        {canDiscount && (
          <Button variant="outline" onClick={() => setDiscountOpen(true)}>
            {hasDiscount ? "Change discount" : "Discount"}
          </Button>
        )}
        {canDiscount && hasDiscount && (
          <Button
            variant="ghost"
            disabled={removal.isPending}
            onClick={() => removal.mutate()}
          >
            Remove discount
          </Button>
        )}
        {can("order.view") && (
          <Button variant="outline" onClick={() => setReceiptOpen(true)}>
            {order.payment_status === "paid" ? "Print receipt" : "Print bill"}
          </Button>
        )}
      </div>

      {(payments.data?.payments.length ?? 0) > 0 && (
        <ul className="divide-y rounded-md border text-sm">
          {payments.data!.payments.map((p) => (
            <li
              key={p.id}
              className="flex items-start justify-between gap-3 p-3"
            >
              <div>
                <p className="font-medium">
                  {METHOD_LABEL[p.method]} ·{" "}
                  {formatMoney(p.amount, order.currency)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatTime(p.created_at, branch?.timezone)}
                  {p.reference ? ` · ${p.reference}` : ""}
                  {Number(p.change) > 0
                    ? ` · change ${formatMoney(p.change, order.currency)}`
                    : ""}
                </p>
                {Number(p.refunded) > 0 && (
                  <p className="text-xs text-destructive">
                    Refunded {formatMoney(p.refunded, order.currency)}
                  </p>
                )}
              </div>
              {can("payment.refund") && refundable(p) > 0 && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-destructive"
                  onClick={() => setRefunding(p)}
                >
                  Refund
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {(payments.data?.refunds.length ?? 0) > 0 && (
        <ul className="space-y-1 text-xs text-muted-foreground">
          {payments.data!.refunds.map((r) => (
            <li key={r.id}>
              Refund {formatMoney(r.amount, order.currency)} · {r.reason}
            </li>
          ))}
        </ul>
      )}

      <PayDialog open={payOpen} onOpenChange={setPayOpen} order={order} />
      <DiscountDialog
        open={discountOpen}
        onOpenChange={setDiscountOpen}
        order={order}
      />
      <RefundDialog
        open={!!refunding}
        onOpenChange={(o) => !o && setRefunding(null)}
        order={order}
        payment={refunding}
      />
      <ReceiptDialog
        orderId={order.id}
        open={receiptOpen}
        onOpenChange={setReceiptOpen}
      />
    </section>
  );
}
