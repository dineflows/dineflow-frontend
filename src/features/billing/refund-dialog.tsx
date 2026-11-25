"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { invalidateOrders } from "@/features/orders/api";
import { useSubmitKey } from "@/features/pos/use-submit-key";
import { errorMessage } from "@/lib/errors";
import { formatMoney, fromCents, toCents } from "@/lib/money";
import type { Payment } from "@/types/order";
import { refundPayment } from "./api";
import { METHOD_LABEL } from "./methods";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: { id: string; branch_id: string; currency: string };
  payment: Payment | null;
};

export function refundable(payment: Payment): number {
  return (toCents(payment.amount) ?? 0) - (toCents(payment.refunded) ?? 0);
}

export function RefundDialog({ open, onOpenChange, order, payment }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && payment && (
          <RefundForm
            key={payment.id}
            order={order}
            payment={payment}
            onOpenChange={onOpenChange}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RefundForm({
  order,
  payment,
  onOpenChange,
}: Pick<Props, "order" | "payment" | "onOpenChange"> & { payment: Payment }) {
  const queryClient = useQueryClient();
  const { keyFor, reset } = useSubmitKey();
  const [amount, setAmount] = useState(fromCents(refundable(payment)));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const mutation = useMutation({
    mutationFn: (body: { amount: string; reason: string }) =>
      refundPayment(order.id, payment!.id, body, keyFor(JSON.stringify(body))),
    onSuccess: () => {
      toast.success("Refund recorded");
      reset();
      invalidateOrders(queryClient, order.branch_id);
      onOpenChange(false);
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const max = refundable(payment);
  const cents = toCents(amount);
  const amountProblem =
    cents === null || cents <= 0
      ? "Enter an amount like 500 or 500.50"
      : cents > max
        ? `At most ${formatMoney(fromCents(max), order.currency)} can be refunded for this payment`
        : null;
  const reasonProblem =
    reason.trim().length < 3 ? "Enter a reason (at least 3 characters)" : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (amountProblem || reasonProblem) return;
    setError(null);
    mutation.mutate({ amount: amount.trim(), reason: reason.trim() });
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Refund payment</DialogTitle>
        <DialogDescription>
          {METHOD_LABEL[payment.method]} payment of{" "}
          {formatMoney(payment.amount, order.currency)}. Give the money back the
          same way, then record it here.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="refund-amount">Amount</Label>
          <Input
            id="refund-amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          {(touched || (cents !== null && cents > max)) && amountProblem && (
            <p className="text-sm text-destructive">{amountProblem}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="refund-reason">Reason</Label>
          <Textarea
            id="refund-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          {touched && reasonProblem && (
            <p className="text-sm text-destructive">{reasonProblem}</p>
          )}
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="destructive"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Refunding..." : "Refund"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
