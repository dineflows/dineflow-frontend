"use client";

import {  useState } from "react";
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
import { zodFieldErrors } from "@/lib/forms";
import type { Category } from "@/types/menu";
import { createCategory, menuKeys, updateCategory } from "./api";

const schema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(60, "At most 60 characters"),
  description: z.string().max(300, "At most 300 characters"),
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  category?: Category | null; // present = edit mode
};

export function CategoryDialog({ open, onOpenChange, category }: Props) {
  const queryClient = useQueryClient();
 const [values, setValues] = useState(() => ({
  name: category?.name ?? "",
  description: category?.description ?? "",
}));
const [isActive, setIsActive] = useState(() => category?.is_active ?? true);
const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: (v: z.infer<typeof schema>) =>
      category
        ? updateCategory(category.id, { name: v.name, description: v.description, is_active: isActive })
        : createCategory({ name: v.name, description: v.description || undefined }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: menuKeys.all });
      toast.success(category ? "Category updated" : "Category added");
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
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? "Edit category" : "Add category"}</DialogTitle>
          <DialogDescription>Categories group items on the menu, for example Rice or Beverages.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {mutation.error instanceof ApiError && (
            <Alert variant="destructive">
              <AlertDescription>{mutation.error.message}</AlertDescription>
            </Alert>
          )}
          <Field
            id="category_name"
            label="Name"
            value={values.name}
            onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
            error={errors.name}
          />
          <div className="space-y-1.5">
            <Label htmlFor="category_description">Description (optional)</Label>
            <Textarea
              id="category_description"
              value={values.description}
              onChange={(e) => setValues((v) => ({ ...v, description: e.target.value }))}
            />
            {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
          </div>
          {category && (
            <div className="flex items-center justify-between rounded-md border p-3">
              <Label htmlFor="category_active">Show on the menu</Label>
              <Switch id="category_active" checked={isActive} onCheckedChange={setIsActive} />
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