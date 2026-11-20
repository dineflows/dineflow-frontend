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
import { isValidMoney } from "@/lib/money";
import type { Variant } from "@/types/menu";
import { createVariant, menuKeys, updateVariant } from "./api";

const schema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(60, "At most 60 characters"),
  price_delta: z.string().trim().refine(isValidMoney, "Enter an amount like 0 or 300.00"),
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemId: string;
  variant?: Variant | null;
  currency?: string;
};

export function VariantDialog({ open, onOpenChange, itemId, variant, currency }: Props) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({ name: variant?.name ?? "", price_delta: variant?.price_delta ?? "0" });
  const [isDefault, setIsDefault] = useState(variant?.is_default ?? false);
  const [isActive, setIsActive] = useState(variant?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: (v: z.infer<typeof schema>) =>
      variant
        ? updateVariant(itemId, variant.id, { ...v, is_default: isDefault, is_active: isActive })
        : createVariant(itemId, { ...v, is_default: isDefault }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: menuKeys.all });
      toast.success(variant ? "Variant updated" : "Variant added");
      onOpenChange(false);
    },
    onError: (err) => {
      setErrors(apiFieldErrors(err));
      if (!(err instanceof ApiError)) toast.error(errorMessage(err));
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
    mutation.error instanceof ApiError && Object.keys(errors).length === 0 ? mutation.error.message : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{variant ? "Edit variant" : "Add variant"}</DialogTitle>
          <DialogDescription>
            The extra price is added to the item price. Use 0 when the variant costs the same.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {serverMessage && (
            <Alert variant="destructive">
              <AlertDescription>{serverMessage}</AlertDescription>
            </Alert>
          )}
          <Field
            id="variant_name"
            label="Name"
            placeholder="Large"
            value={values.name}
            onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
            error={errors.name}
          />
          <Field
            id="variant_delta"
            label={`Extra price${currency ? ` (${currency})` : ""}`}
            inputMode="decimal"
            value={values.price_delta}
            onChange={(e) => setValues((v) => ({ ...v, price_delta: e.target.value }))}
            error={errors.price_delta}
          />
          <div className="flex items-center justify-between rounded-md border p-3">
            <Label htmlFor="variant_default">Selected by default</Label>
            <Switch id="variant_default" checked={isDefault} onCheckedChange={setIsDefault} />
          </div>
          {variant && (
            <div className="flex items-center justify-between rounded-md border p-3">
              <Label htmlFor="variant_active">Available</Label>
              <Switch id="variant_active" checked={isActive} onCheckedChange={setIsActive} />
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
