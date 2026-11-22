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
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/errors";
import type { TaxRate } from "@/types/settings";
import {
  deleteTaxRate,
  listTaxRates,
  settingsKeys,
  updateTaxRate,
} from "./api";
import { TaxRateDialog } from "./tax-rate-dialog";

export function TaxRatesTab({ canEdit }: { canEdit: boolean }) {
  const queryClient = useQueryClient();

  const rates = useQuery({
    queryKey: settingsKeys.taxRates,
    queryFn: listTaxRates,
  });

  const [dialog, setDialog] = useState<{
    open: boolean;
    rate: TaxRate | null;
  }>({
    open: false,
    rate: null,
  });

  const [deleting, setDeleting] = useState<TaxRate | null>(null);

  const refresh = () =>
    queryClient.invalidateQueries({
      queryKey: settingsKeys.taxRates,
    });

  const makeDefault = useMutation({
    mutationFn: (r: TaxRate) =>
      updateTaxRate(r.id, { is_default: true }),
    onSuccess: refresh,
    onError: (err) => toast.error(errorMessage(err)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteTaxRate(id),
    onSuccess: () => {
      toast.success("Tax rate deleted");
      setDeleting(null);
      refresh();
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <strong>Inclusive</strong> taxes are already part of the menu prices.
          <strong> Exclusive</strong> taxes are added on top when the bill is made.
        </p>

        {canEdit && (
          <Button onClick={() => setDialog({ open: true, rate: null })}>
            <Plus className="size-4" />
            Add tax rate
          </Button>
        )}
      </div>

      {rates.isLoading ? (
        <Skeleton className="h-32" />
      ) : rates.isError ? (
        <Button variant="outline" onClick={() => rates.refetch()}>
          Could not load tax rates. Try again
        </Button>
      ) : (rates.data ?? []).length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No tax rates yet. Orders are billed without tax until you add one.
        </p>
      ) : (
        <ul className="divide-y rounded-md border">
          {(rates.data ?? []).map((r) => (
            <li
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 p-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{r.name}</span>
                  <span className="text-sm">{r.rate_percent}%</span>

                  {r.is_default && <Badge>Default</Badge>}

                  <Badge variant="secondary">
                    {r.is_inclusive ? "Inclusive" : "Exclusive"}
                  </Badge>

                  {!r.is_active && (
                    <Badge variant="outline">Inactive</Badge>
                  )}
                </div>
              </div>

              {canEdit && (
                <div className="flex gap-1">
                  {!r.is_default && r.is_active && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={makeDefault.isPending}
                      onClick={() => makeDefault.mutate(r)}
                    >
                      Make default
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setDialog({ open: true, rate: r })}
                  >
                    Edit
                  </Button>

                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => setDeleting(r)}
                  >
                    Delete
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <TaxRateDialog
        open={dialog.open}
        onOpenChange={(open) =>
          setDialog((d) => ({ ...d, open }))
        }
        rate={dialog.rate}
      />

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete &quot;{deleting?.name}&quot;?
            </AlertDialogTitle>

            <AlertDialogDescription>
              Tax rates used on past orders cannot be deleted. Mark them
              inactive in Edit instead.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>

            <AlertDialogAction
              onClick={() => deleting && remove.mutate(deleting.id)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
