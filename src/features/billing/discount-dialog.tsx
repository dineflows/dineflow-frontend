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
import { Textarea } from "@/components/ui/textarea";
import { invalidateOrders } from "@/features/orders/api";
import { isValidPercent } from "@/features/settings/percent";
import { errorMessage } from "@/lib/errors";
import { formatMoney, isValidMoney, toCents } from "@/lib/money";
import type { OrderDetailFull } from "@/types/order";
import { setDiscount } from "./api";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Pick<OrderDetailFull, "id" | "branch_id" | "subtotal" | "currency">;
};

export function DiscountDialog({ open, onOpenChange, order }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && <DiscountForm order={order} onOpenChange={onOpenChange} />}
      </DialogContent>
    </Dialog>
  );
}

function DiscountForm({
  order,
  onOpenChange,
}: Pick<Props, "order" | "onOpenChange">) {
  const queryClient = useQueryClient();
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      setDiscount(order.id, {
        type,
        value: value.trim(),
        reason: reason.trim(),
      }),
    onSuccess: () => {
      toast.success("Discount applied");
      invalidateOrders(queryClient, order.branch_id);
      onOpenChange(false);
    },
    onError: (err) => setError(errorMessage(err)),
  });

  const subtotalCents = toCents(order.subtotal) ?? 0;
  const valueProblem =
    type === "percent"
      ? isValidPercent(value) && Number(value) > 0
        ? null
        : "Enter a percentage above 0 and up to 100, like 10 or 12.5"
      : isValidMoney(value) && (toCents(value) ?? 0) > 0
        ? (toCents(value) ?? 0) > subtotalCents
          ? `The discount cannot be more than the subtotal (${formatMoney(order.subtotal, order.currency)})`
          : null
        : "Enter an amount like 500 or 500.50";
  const reasonProblem =
    reason.trim().length < 3 ? "Enter a reason (at least 3 characters)" : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (valueProblem || reasonProblem) return;
    setError(null);
    mutation.mutate();
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Apply a discount</DialogTitle>
        <DialogDescription>
          It applies to the whole order and is recorded with your name and the
          reason.
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <RadioGroup
          value={type}
          onValueChange={(v) => setType(v as "percent" | "fixed")}
          className="grid grid-cols-2 gap-2"
        >
          <div className="flex items-center gap-2 rounded-md border p-2">
            <RadioGroupItem value="percent" id="discount-percent" />
            <Label htmlFor="discount-percent" className="font-normal">
              Percentage (%)
            </Label>
          </div>
          <div className="flex items-center gap-2 rounded-md border p-2">
            <RadioGroupItem value="fixed" id="discount-fixed" />
            <Label htmlFor="discount-fixed" className="font-normal">
              Fixed amount
            </Label>
          </div>
        </RadioGroup>

        <div className="space-y-1.5">
          <Label htmlFor="discount-value">Value</Label>
          <Input
            id="discount-value"
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          {touched && valueProblem && (
            <p className="text-sm text-destructive">{valueProblem}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="discount-reason">Reason</Label>
          <Textarea
            id="discount-reason"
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
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? "Applying..." : "Apply discount"}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
