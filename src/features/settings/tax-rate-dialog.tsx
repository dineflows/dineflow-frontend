"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";

import { Field } from "@/components/form-field";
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
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { ApiError } from "@/lib/api-client";
import { errorMessage } from "@/lib/errors";
import { apiFieldErrors, zodFieldErrors } from "@/lib/forms";
import type { TaxRate } from "@/types/settings";
import { createTaxRate, settingsKeys, updateTaxRate } from "./api";
import { isValidPercent } from "./percent";

const schema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(50, "At most 50 characters"),
  rate_percent: z.string().trim().refine(
    isValidPercent,
    "Enter a percentage between 0 and 100, like 15 or 12.5",
  ),
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rate?: TaxRate | null;
};

export function TaxRateDialog({ open, onOpenChange, rate }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <TaxRateDialogForm
            key={rate?.id ?? "new"}
            onOpenChange={onOpenChange}
            rate={rate}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TaxRateDialogForm({ onOpenChange, rate }: Omit<Props, "open">) {
  const queryClient = useQueryClient();

  const [values, setValues] = useState({
    name: rate?.name ?? "",
    rate_percent: rate?.rate_percent ?? "",
  });

  const [isInclusive, setIsInclusive] = useState(rate?.is_inclusive ?? false);
  const [isDefault, setIsDefault] = useState(rate?.is_default ?? false);
  const [isActive, setIsActive] = useState(rate?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: (v: z.infer<typeof schema>) => {
      const base = {
        ...v,
        is_inclusive: isInclusive,
        is_default: isDefault,
      };

      return rate
        ? updateTaxRate(rate.id, { ...base, is_active: isActive })
        : createTaxRate(base);
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: settingsKeys.taxRates,
      });

      toast.success(rate ? "Tax rate updated" : "Tax rate added");
      onOpenChange(false);
    },

    onError: (err) => {
      setErrors(apiFieldErrors(err));

      if (!(err instanceof ApiError)) {
        toast.error(errorMessage(err));
      }
    },
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();

    const parsed = schema.safeParse(values);

    if (!parsed.success) {
      setErrors(zodFieldErrors(parsed.error));
      return;
    }

    setErrors({});
    mutation.mutate(parsed.data);
  }

  const serverMessage =
    mutation.error instanceof ApiError && Object.keys(errors).length === 0
      ? mutation.error.message
      : null;

  return (
    <>
        <DialogHeader>
          <DialogTitle>{rate ? "Edit tax rate" : "Add tax rate"}</DialogTitle>
          <DialogDescription>
            The default rate is applied to new orders.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {serverMessage && (
            <Alert variant="destructive">
              <AlertDescription>{serverMessage}</AlertDescription>
            </Alert>
          )}

          <Field
            id="tax_name"
            label="Name"
            placeholder="VAT"
            value={values.name}
            onChange={(e) =>
              setValues((v) => ({ ...v, name: e.target.value }))
            }
            error={errors.name}
          />

          <Field
            id="tax_percent"
            label="Rate (%)"
            inputMode="decimal"
            placeholder="15"
            value={values.rate_percent}
            onChange={(e) =>
              setValues((v) => ({ ...v, rate_percent: e.target.value }))
            }
            error={errors.rate_percent}
          />

          <div className="flex items-center justify-between rounded-md border p-3">
            <div>
              <Label htmlFor="tax_inclusive">
                Prices already include this tax
              </Label>
              <p className="text-xs text-muted-foreground">
                Off: the tax is added on top at billing.
              </p>
            </div>

            <Switch
              id="tax_inclusive"
              checked={isInclusive}
              onCheckedChange={setIsInclusive}
            />
          </div>

          <div className="flex items-center justify-between rounded-md border p-3">
            <Label htmlFor="tax_default">Default rate</Label>
            <Switch
              id="tax_default"
              checked={isDefault}
              onCheckedChange={setIsDefault}
            />
          </div>

          {rate && (
            <div className="flex items-center justify-between rounded-md border p-3">
              <Label htmlFor="tax_active">Active</Label>
              <Switch
                id="tax_active"
                checked={isActive}
                onCheckedChange={setIsActive}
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

            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
    </>
  );
}
