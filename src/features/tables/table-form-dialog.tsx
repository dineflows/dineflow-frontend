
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
import { ApiError } from "@/lib/api-client";
import { errorMessage } from "@/lib/errors";
import { zodFieldErrors } from "@/lib/forms";
import type { RestaurantTable } from "@/types/table";
import { createTable, tableKeys, updateTable } from "./api";

const schema = z.object({
  table_number: z.string().trim().min(1, "Enter a table number").max(20, "At most 20 characters"),
  capacity: z.coerce.number().int("Whole numbers only").min(1, "At least 1 seat").max(100, "At most 100 seats"),
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  branchId: string;
  table?: RestaurantTable | null;
};

type FormValues = {
  table_number: string;
  capacity: string;
};

export function TableFormDialog({ open, onOpenChange, branchId, table }: Props) {
  const formKey = `${table?.id ?? "new"}-${open ? "open" : "closed"}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {open && (
          <TableForm
            key={formKey}
            onOpenChange={onOpenChange}
            branchId={branchId}
            table={table}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TableForm({
  onOpenChange,
  branchId,
  table,
}: Omit<Props, "open">) {
  const queryClient = useQueryClient();

  const [values, setValues] = useState<FormValues>(() => ({
    table_number: table?.table_number ?? "",
    capacity: String(table?.capacity ?? 4),
  }));

  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: (input: { table_number: string; capacity: number }) =>
      table
        ? updateTable(table.id, input)
        : createTable({ branch_id: branchId, ...input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tableKeys.all(branchId) });
      toast.success(table ? "Table updated" : "Table added");
      onOpenChange(false);
    },
    onError: (err) => {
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

  return (
    <>
      <DialogHeader>
        <DialogTitle>{table ? "Edit table" : "Add table"}</DialogTitle>
        <DialogDescription>
          Table numbers must be unique within the branch.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {mutation.error instanceof ApiError && (
          <Alert variant="destructive">
            <AlertDescription>{mutation.error.message}</AlertDescription>
          </Alert>
        )}

        <Field
          id="table_number"
          label="Table number"
          value={values.table_number}
          onChange={(e) =>
            setValues((v) => ({ ...v, table_number: e.target.value }))
          }
          error={errors.table_number}
        />

        <Field
          id="capacity"
          label="Seats"
          type="number"
          min={1}
          max={100}
          value={values.capacity}
          onChange={(e) =>
            setValues((v) => ({ ...v, capacity: e.target.value }))
          }
          error={errors.capacity}
        />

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
