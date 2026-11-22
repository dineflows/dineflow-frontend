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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useBaseCurrency } from "@/features/profile/use-profile";
import { ApiError } from "@/lib/api-client";
import { errorMessage } from "@/lib/errors";
import { apiFieldErrors, zodFieldErrors } from "@/lib/forms";
import { isValidMoney } from "@/lib/money";
import type { Category, MenuItem } from "@/types/menu";
import { createItem, deleteItemImage, menuKeys, updateItem, uploadItemImage } from "./api";
import { ImageField } from "./image-field";

const schema = z.object({
  category_id: z.string().min(1, "Choose a category"),
  name: z.string().trim().min(2, "At least 2 characters").max(100, "At most 100 characters"),
  description: z.string().max(500, "At most 500 characters"),
  base_price: z.string().trim().refine(isValidMoney, "Enter an amount like 950 or 950.50"),
  prep_time_minutes: z.coerce.number().int("Whole minutes only").min(0, "Cannot be negative").max(600, "At most 600 minutes"),
});

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  defaultCategoryId?: string;
  item?: MenuItem | null; // present = edit mode
};

const emptyValues = (categoryId: string) => ({
  category_id: categoryId,
  name: "",
  description: "",
  base_price: "",
  prep_time_minutes: "10",
});

export function ItemDialog({ open, onOpenChange, categories, defaultCategoryId, item }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        {open && (
          <ItemDialogForm
            key={`${item?.id ?? "new"}-${defaultCategoryId ?? ""}`}
            onOpenChange={onOpenChange}
            categories={categories}
            defaultCategoryId={defaultCategoryId}
            item={item}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ItemDialogForm({ onOpenChange, categories, defaultCategoryId, item }: Omit<Props, "open">) {
  const queryClient = useQueryClient();
  const currency = useBaseCurrency();
  const [values, setValues] = useState(() =>
    item
      ? {
          category_id: item.category_id,
          name: item.name,
          description: item.description ?? "",
          base_price: item.base_price,
          prep_time_minutes: String(item.prep_time_minutes),
        }
      : emptyValues(defaultCategoryId ?? categories[0]?.id ?? ""),
  );
  const [isActive, setIsActive] = useState(item?.is_active ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: async (v: z.infer<typeof schema>) => {
      const base = {
        category_id: v.category_id,
        name: v.name,
        base_price: v.base_price,
        prep_time_minutes: v.prep_time_minutes,
      };
      const saved = item
        ? await updateItem(item.id, { ...base, description: v.description, is_active: isActive })
        : await createItem({ ...base, description: v.description || undefined });

      // The item is already saved; a photo problem must not look like a failed save.
      let imageError: string | null = null;
      try {
        if (file) await uploadItemImage(saved.id, file);
        else if (item?.image_url && removeImage) await deleteItemImage(saved.id);
      } catch (err) {
        imageError = errorMessage(err);
      }
      return { imageError };
    },
    onSuccess: ({ imageError }) => {
      queryClient.invalidateQueries({ queryKey: menuKeys.all });
      if (imageError) toast.warning(`Saved, but the photo failed: ${imageError}`);
      else toast.success(item ? "Item updated" : "Item added");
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
  const serverMessage =
    mutation.error instanceof ApiError && Object.keys(errors).length === 0 ? mutation.error.message : null;

  return (
    <>
        <DialogHeader>
          <DialogTitle>{item ? "Edit item" : "Add item"}</DialogTitle>
          <DialogDescription>
            Prices are in {currency ?? "your base currency"}. Branches can override the price and availability later.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {serverMessage && (
            <Alert variant="destructive">
              <AlertDescription>{serverMessage}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="item_category">Category</Label>
            <Select value={values.category_id} onValueChange={(v) => v && set("category_id", v)}>
              <SelectTrigger id="item_category" aria-label="Category">
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category_id && <p className="text-sm text-destructive">{errors.category_id}</p>}
          </div>

          <Field id="item_name" label="Name" value={values.name} onChange={(e) => set("name", e.target.value)} error={errors.name} />

          <div className="space-y-1.5">
            <Label htmlFor="item_description">Description (optional)</Label>
            <Textarea id="item_description" value={values.description} onChange={(e) => set("description", e.target.value)} />
            {errors.description && <p className="text-sm text-destructive">{errors.description}</p>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="base_price"
              label={`Price${currency ? ` (${currency})` : ""}`}
              inputMode="decimal"
              placeholder="950.00"
              value={values.base_price}
              onChange={(e) => set("base_price", e.target.value)}
              error={errors.base_price}
            />
            <Field
              id="prep_time_minutes"
              label="Preparation time (min)"
              type="number"
              min={0}
              max={600}
              value={values.prep_time_minutes}
              onChange={(e) => set("prep_time_minutes", e.target.value)}
              error={errors.prep_time_minutes}
            />
          </div>

          <ImageField
            currentUrl={item?.image_url ?? null}
            file={file}
            removeCurrent={removeImage}
            onFile={setFile}
            onRemoveCurrent={setRemoveImage}
          />

          {item && (
            <div className="flex items-center justify-between rounded-md border p-3">
              <div>
                <Label htmlFor="item_active">Available to sell</Label>
                <p className="text-xs text-muted-foreground">Inactive items are hidden from the POS menu.</p>
              </div>
              <Switch id="item_active" checked={isActive} onCheckedChange={setIsActive} />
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