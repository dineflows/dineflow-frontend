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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { invalidateOrders } from "@/features/orders/api";
import { useSubmitKey } from "@/features/pos/use-submit-key";
import { errorMessage } from "@/lib/errors";
import { formatMoney, fromCents, splitShare, toCents } from "@/lib/money";
import type { OrderDetailFull, PaymentMethod } from "@/types/order";
import { payOrder, type PayBody } from "./api";
import { METHODS } from "./methods";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Pick<OrderDetailFull, "id" | "branch_id" | "balance" | "currency">;
};

export function PayDialog({ open, onOpenChange, order }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        {open && <PayForm order={order} onOpenChange={onOpenChange} />}
      </DialogContent>
    </Dialog>
  );
}

function PayForm({
  order,
  onOpenChange,
}: Pick<Props, "order" | "onOpenChange">) {
  const queryClient = useQueryClient();
  const { keyFor, reset } = useSubmitKey();
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [amount, setAmount] = useState(order.balance);
  const [tendered, setTendered] = useState("");
  const [reference, setReference] = useState("");
  const [people, setPeople] = useState("2");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (body: PayBody) =>
      payOrder(order.id, body, keyFor(JSON.stringify(body))),
    onSuccess: ({ payment }) => {
      const change = toCents(payment.change) ?? 0;
      toast.success(
        change > 0
          ? `Payment received. Give ${formatMoney(payment.change, order.currency)} change.`
          : `Payment of ${formatMoney(payment.amount, order.currency)} received`,
      );
      reset();
      invalidateOrders(queryClient, order.branch_id);
      onOpenChange(false);
    },
    // The same key is kept, so pressing Pay again after an error can never charge twice.
    onError: (err) => setError(errorMessage(err)),
  });

  const balanceCents = toCents(order.balance) ?? 0;
  const amountCents = toCents(amount);
  const tenderedCents = tendered.trim() === "" ? null : toCents(tendered);

  const amountProblem =
    amountCents === null || amountCents <= 0
      ? "Enter an amount like 1500 or 1500.50"
      : amountCents > balanceCents
        ? `That is more than the balance (${formatMoney(order.balance, order.currency)})`
        : null;
  const tenderedProblem =
    method !== "cash" || tendered.trim() === ""
      ? null
      : tenderedCents === null
        ? "Enter the cash handed over"
        : amountCents !== null && tenderedCents < amountCents
          ? "The cash handed over is less than the amount"
          : null;
  const change =
    method === "cash" &&
    amountCents !== null &&
    tenderedCents !== null &&
    tenderedCents >= amountCents
      ? fromCents(tenderedCents - amountCents)
      : null;
  const canPay = !amountProblem && !tenderedProblem && !mutation.isPending;

  const guests = Math.min(20, Math.max(2, Math.trunc(Number(people)) || 2));

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!canPay) return;
    setError(null);
    const body: PayBody = { method, amount: amount.trim() };
    if (method === "cash" && tendered.trim() !== "")
      body.tendered = tendered.trim();
    if (method !== "cash" && reference.trim() !== "")
      body.reference = reference.trim();
    mutation.mutate(body);
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Take payment</DialogTitle>
        <DialogDescription>
          Balance to pay: {formatMoney(order.balance, order.currency)}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={submit} className="space-y-5" noValidate>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Method</legend>
          <RadioGroup
            value={method}
            onValueChange={(v) => setMethod(v as PaymentMethod)}
            className="grid grid-cols-3 gap-2"
          >
            {METHODS.map((m) => (
              <div
                key={m.value}
                className="flex items-center gap-2 rounded-md border p-2"
              >
                <RadioGroupItem value={m.value} id={`method-${m.value}`} />
                <Label htmlFor={`method-${m.value}`} className="font-normal">
                  {m.label}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </fieldset>

        <div className="space-y-2">
          <Label htmlFor="pay-amount">Amount</Label>
          <Input
            id="pay-amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={!!amountProblem}
          />
          {amountProblem && (
            <p className="text-sm text-destructive">{amountProblem}</p>
          )}
          <div className="flex flex-wrap items-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAmount(order.balance)}
            >
              Full balance
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAmount(fromCents(splitShare(balanceCents, 2)))}
            >
              Half
            </Button>
            <div className="ml-auto flex items-end gap-2">
              <div className="space-y-1">
                <Label htmlFor="pay-people" className="text-xs">
                  Split equally between
                </Label>
                <Input
                  id="pay-people"
                  type="number"
                  min={2}
                  max={20}
                  className="h-8 w-20"
                  value={people}
                  onChange={(e) => setPeople(e.target.value)}
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() =>
                  setAmount(fromCents(splitShare(balanceCents, guests)))
                }
              >
                Use 1/{guests}
              </Button>
            </div>
          </div>
        </div>

        {method === "cash" ? (
          <div className="space-y-2">
            <Label htmlFor="pay-tendered">Cash handed over (optional)</Label>
            <div className="flex gap-2">
              <Input
                id="pay-tendered"
                inputMode="decimal"
                value={tendered}
                onChange={(e) => setTendered(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setTendered(amount)}
              >
                Exact
              </Button>
            </div>
            {tenderedProblem && (
              <p className="text-sm text-destructive">{tenderedProblem}</p>
            )}
            {change && (
              <p className="text-sm font-medium">
                Change to give: {formatMoney(change, order.currency)}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="pay-reference">
              {method === "card"
                ? "Card slip / approval code (optional)"
                : "Transfer reference (optional)"}
            </Label>
            <Input
              id="pay-reference"
              maxLength={100}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
            />
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={!canPay}>
            {mutation.isPending
              ? "Processing..."
              : amountCents && amountCents > 0
                ? `Pay ${formatMoney(amount.trim(), order.currency)}`
                : "Pay"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
