"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/errors";
import { formatMoney } from "@/lib/money";
import type { AddOn } from "@/types/menu";
import { AddOnDialog } from "./add-on-dialog";
import { deleteAddOn, listAddOns, menuKeys, setItemAddOns } from "./api";

type Props = { itemId: string; linked: AddOn[]; currency?: string };

export function AddOnsTab({ itemId, linked, currency }: Props) {
  const queryClient = useQueryClient();
  const addOns = useQuery({ queryKey: menuKeys.addOns, queryFn: listAddOns });

  const linkedKey = linked.map((a) => a.id).sort().join(",");
  const [selected, setSelected] = useState<Set<string>>(() => new Set(linked.map((a) => a.id)));

  const [dialog, setDialog] = useState<{ open: boolean; addOn: AddOn | null }>({ open: false, addOn: null });
  const [deleting, setDeleting] = useState<AddOn | null>(null);

  const dirty = [...selected].sort().join(",") !== linkedKey;

  const save = useMutation({
    mutationFn: () => setItemAddOns(itemId, [...selected]),
    onSuccess: () => {
      toast.success("Add-ons updated");
      queryClient.invalidateQueries({ queryKey: menuKeys.all });
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteAddOn(id),
    onSuccess: () => {
      toast.success("Add-on deleted");
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: menuKeys.all });
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  function toggle(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">Tick the add-ons this item offers.</p>
        <Button size="sm" variant="outline" onClick={() => setDialog({ open: true, addOn: null })}>
          <Plus className="size-4" /> New add-on
        </Button>
      </div>

      {addOns.isLoading ? (
        <Skeleton className="h-24" />
      ) : addOns.isError ? (
        <Button variant="outline" onClick={() => addOns.refetch()}>
          Could not load add-ons. Try again
        </Button>
      ) : (addOns.data ?? []).length === 0 ? (
        <p className="text-sm text-muted-foreground">No add-ons yet. Create one with “New add-on”.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {(addOns.data ?? []).map((a) => (
            <li key={a.id} className="flex items-center gap-3 p-3">
              <Checkbox
                id={`addon-${a.id}`}
                checked={selected.has(a.id)}
                onCheckedChange={(checked) => toggle(a.id, checked === true)}
              />
              <Label htmlFor={`addon-${a.id}`} className="flex flex-1 flex-wrap items-center gap-2 font-normal">
                <span className="font-medium">{a.name}</span>
                <span className="text-muted-foreground">{formatMoney(a.price, currency)}</span>
                {!a.is_active && <Badge variant="outline">Hidden</Badge>}
              </Label>
              <Button size="sm" variant="ghost" onClick={() => setDialog({ open: true, addOn: a })}>
                Edit
              </Button>
              <Button size="sm" variant="ghost" className="text-destructive" onClick={() => setDeleting(a)}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}

      <Button disabled={!dirty || save.isPending} onClick={() => save.mutate()}>
        {save.isPending ? "Saving..." : "Save selection"}
      </Button>

      <AddOnDialog
        key={`${dialog.open}-${dialog.addOn?.id ?? "new"}`}
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        addOn={dialog.addOn}
        currency={currency}
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete add-on “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              It will be removed from every item that offers it. Add-ons used on past orders cannot be deleted. Mark
              them as not available in Edit instead.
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
