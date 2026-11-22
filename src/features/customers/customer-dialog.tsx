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
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api-client";
import { errorMessage } from "@/lib/errors";
import { apiFieldErrors, zodFieldErrors } from "@/lib/forms";
import { normalizePhone } from "@/lib/phone";
import type { Customer, CustomerDetail } from "@/types/customer";
import { createCustomer, customerKeys, updateCustomer } from "./api";

const schema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(100, "At most 100 characters"),
  phone: z.string().refine((v) => normalizePhone(v) !== null, "Enter a valid phone number (7-15 digits)"),
  email: z
    .string()
    .trim()
    .max(254, "At most 254 characters")
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "Enter a valid email"),
  notes: z.string().max(500, "At most 500 characters"),
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer?: Customer | null;
  onSaved?: (customer: CustomerDetail) => void;
};

export function CustomerDialog({ open, onOpenChange, customer, onSaved }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <CustomerForm
            key={customer?.id ?? "new"}
            onOpenChange={onOpenChange}
            customer={customer}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function CustomerForm({ onOpenChange, customer, onSaved }: Omit<Props, "open">) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    email: customer?.email ?? "",
    notes: customer?.notes ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const mutation = useMutation({
    mutationFn: (v: z.infer<typeof schema>) =>
      customer
        ? updateCustomer(customer.id, { name: v.name, phone: v.phone, email: v.email, notes: v.notes })
        : createCustomer({ name: v.name, phone: v.phone, email: v.email || undefined, notes: v.notes || undefined }),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: customerKeys.all });
      toast.success(customer ? "Customer updated" : "Customer added");
      onOpenChange(false);
      onSaved?.(saved);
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
  const serverMessage =
    mutation.error instanceof ApiError && Object.keys(errors).length === 0 ? mutation.error.message : null;

  return (
    <>
      <DialogHeader>
        <DialogTitle>{customer ? "Edit customer" : "Add customer"}</DialogTitle>
        <DialogDescription>The phone number identifies the customer, so each number can be used once.</DialogDescription>
      </DialogHeader>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {serverMessage && (
          <Alert variant="destructive">
            <AlertDescription>{serverMessage}</AlertDescription>
          </Alert>
        )}
        <Field id="customer_name" label="Name" value={values.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />
        <Field
          id="customer_phone"
          label="Phone"
          type="tel"
          placeholder="077 123 4567"
          value={values.phone}
          onChange={(e) => set("phone", e.target.value)}
          error={errors.phone}
        />
        <Field
          id="customer_email"
          label="Email (optional)"
          type="email"
          value={values.email}
          onChange={(e) => set("email", e.target.value)}
          error={errors.email}
        />
        <div className="space-y-1.5">
          <Label htmlFor="customer_notes">Notes (optional)</Label>
          <Textarea id="customer_notes" value={values.notes} onChange={(e) => set("notes", e.target.value)} />
          {errors.notes && <p className="text-sm text-destructive">{errors.notes}</p>}
        </div>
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
