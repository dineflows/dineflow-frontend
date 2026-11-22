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
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api-client";
import { errorMessage } from "@/lib/errors";
import { apiFieldErrors, zodFieldErrors } from "@/lib/forms";
import type { Address } from "@/types/customer";
import { addAddress, customerKeys, updateAddress } from "./api";

const schema = z.object({
  label: z.string().trim().max(30, "At most 30 characters"),
  line1: z.string().trim().min(3, "At least 3 characters").max(150, "At most 150 characters"),
  line2: z.string().trim().max(150, "At most 150 characters"),
  city: z.string().trim().min(2, "At least 2 characters").max(80, "At most 80 characters"),
  postal_code: z.string().trim().max(20, "At most 20 characters"),
  instructions: z.string().max(300, "At most 300 characters"),
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId: string;
  address?: Address | null;
  hasOthers: boolean;
};

export function AddressDialog({ open, onOpenChange, customerId, address, hasOthers }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        {open && (
          <AddressForm
            key={address?.id ?? "new"}
            onOpenChange={onOpenChange}
            customerId={customerId}
            address={address}
            hasOthers={hasOthers}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AddressForm({ onOpenChange, customerId, address, hasOthers }: Omit<Props, "open">) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({
    label: address?.label ?? "Home",
    line1: address?.line1 ?? "",
    line2: address?.line2 ?? "",
    city: address?.city ?? "",
    postal_code: address?.postal_code ?? "",
    instructions: address?.instructions ?? "",
  });
  const [makeDefault, setMakeDefault] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: (v: z.infer<typeof schema>) => {
      const label = v.label || "Home";
      return address
        ? updateAddress(customerId, address.id, {
            label,
            line1: v.line1,
            line2: v.line2,
            city: v.city,
            postal_code: v.postal_code,
            instructions: v.instructions,
            ...(makeDefault ? { is_default: true } : {}),
          })
        : addAddress(customerId, {
            label,
            line1: v.line1,
            line2: v.line2 || undefined,
            city: v.city,
            postal_code: v.postal_code || undefined,
            instructions: v.instructions || undefined,
            is_default: makeDefault,
          });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerKeys.all });
      toast.success(address ? "Address updated" : "Address added");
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

  const set = (key: keyof typeof values, value: string) => setValues((v) => ({ ...v, [key]: value }));
  const showDefaultSwitch = address ? !address.is_default : hasOthers;
  const serverMessage =
    mutation.error instanceof ApiError && Object.keys(errors).length === 0 ? mutation.error.message : null;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{address ? "Edit address" : "Add address"}</DialogTitle>
        <DialogDescription>Used for delivery orders. The first address becomes the default.</DialogDescription>
      </DialogHeader>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {serverMessage && (
          <Alert variant="destructive">
            <AlertDescription>{serverMessage}</AlertDescription>
          </Alert>
        )}
        <Field id="address_label" label="Label" placeholder="Home, Work..." value={values.label} onChange={(e) => set("label", e.target.value)} error={errors.label} />
        <Field id="address_line1" label="Address line 1" value={values.line1} onChange={(e) => set("line1", e.target.value)} error={errors.line1} />
        <Field id="address_line2" label="Address line 2 (optional)" value={values.line2} onChange={(e) => set("line2", e.target.value)} error={errors.line2} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="address_city" label="City" value={values.city} onChange={(e) => set("city", e.target.value)} error={errors.city} />
          <Field id="address_postal" label="Postal code (optional)" value={values.postal_code} onChange={(e) => set("postal_code", e.target.value)} error={errors.postal_code} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="address_instructions">Delivery instructions (optional)</Label>
          <Textarea id="address_instructions" placeholder="Gate code, landmark..." value={values.instructions} onChange={(e) => set("instructions", e.target.value)} />
          {errors.instructions && <p className="text-sm text-destructive">{errors.instructions}</p>}
        </div>
        {showDefaultSwitch && (
          <div className="flex items-center justify-between rounded-md border p-3">
            <Label htmlFor="address_default">Make this the default address</Label>
            <Switch id="address_default" checked={makeDefault} onCheckedChange={setMakeDefault} />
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
    </>
  );
}
