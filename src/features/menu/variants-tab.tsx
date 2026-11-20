"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/errors";
import { formatMoney } from "@/lib/money";
import type { Variant } from "@/types/menu";
import { deleteVariant, menuKeys, updateVariant } from "./api";
import { VariantDialog } from "./variant-dialog";

type Props = { itemId: string; variants: Variant[]; currency?: string };

export function VariantsTab({ itemId, variants, currency }: Props) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<{ open: boolean; variant: Variant | null }>({ open: false, variant: null });
  const [deleting, setDeleting] = useState<Variant | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: menuKeys.all });

  const makeDefault = useMutation({
    mutationFn: (v: Variant) => updateVariant(itemId, v.id, { is_default: true }),
    onSuccess: refresh,
    onError: (err) => toast.error(errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteVariant(itemId, id),
    onSuccess: () => {
      toast.success("Variant deleted");
      setDeleting(null);
      refresh();
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          If an item has variants, the waiter picks one when ordering. The default one is pre-selected.
        </p>
        <Button size="sm" onClick={() => setDialog({ open: true, variant: null })}>
          <Plus className="size-4" /> Add
        </Button>
      </div>

      {variants.length === 0 ? (
        <p className="text-sm text-muted-foreground">No variants. The item is sold as it is.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {variants.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-3 p-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{v.name}</span>
                  {v.is_default && <Badge>Default</Badge>}
                  {!v.is_active && <Badge variant="outline">Hidden</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">
                  {Number(v.price_delta) === 0 ? "No extra charge" : `+ ${formatMoney(v.price_delta, currency)}`}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap justify-end gap-1">
                {!v.is_default && (
                  <Button size="sm" variant="ghost" disabled={makeDefault.isPending} onClick={() => makeDefault.mutate(v)}>
                    Make default
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setDialog({ open: true, variant: v })}>
                  Edit
                </Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeleting(v)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <VariantDialog
        key={`${dialog.open}-${dialog.variant?.id ?? "new"}`}
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        itemId={itemId}
        variant={dialog.variant}
        currency={currency}
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete variant “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Variants used on past orders cannot be deleted. Mark them as not available in Edit instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && remove.mutate(deleting.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
