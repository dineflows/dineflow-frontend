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
import type { AddOn } from "@/types/menu";
import { createAddOn, menuKeys, updateAddOn } from "./api";

const schema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(60, "At most 60 characters"),
  price: z.string().trim().refine(isValidMoney, "Enter an amount like 150 or 150.00"),
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  addOn?: AddOn | null;
  currency?: string;
};

export function AddOnDialog({ open, onOpenChange, addOn, currency }: Props) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({ name: addOn?.name ?? "", price: addOn?.price ?? "" });
  const [isActive, setIsActive] = useState(addOn?.is_active ?? true);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: (v: z.infer<typeof schema>) =>
      addOn ? updateAddOn(addOn.id, { ...v, is_active: isActive }) : createAddOn(v),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: menuKeys.all });
      toast.success(addOn ? "Add-on updated" : "Add-on added");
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
          <DialogTitle>{addOn ? "Edit add-on" : "Add add-on"}</DialogTitle>
          <DialogDescription>
            Add-ons (Extra Cheese, Extra Spicy) are shared by all items. Choose which items offer them in each item&apos;s
            options.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {serverMessage && (
            <Alert variant="destructive">
              <AlertDescription>{serverMessage}</AlertDescription>
            </Alert>
          )}
          <Field
            id="addon_name"
            label="Name"
            value={values.name}
            onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
            error={errors.name}
          />
          <Field
            id="addon_price"
            label={`Price${currency ? ` (${currency})` : ""}`}
            inputMode="decimal"
            value={values.price}
            onChange={(e) => setValues((v) => ({ ...v, price: e.target.value }))}
            error={errors.price}
          />
          {addOn && (
            <div className="flex items-center justify-between rounded-md border p-3">
              <Label htmlFor="addon_active">Available</Label>
              <Switch id="addon_active" checked={isActive} onCheckedChange={setIsActive} />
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
