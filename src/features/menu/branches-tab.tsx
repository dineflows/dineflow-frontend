"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useBranch, type Branch } from "@/features/branches/branch-context";
import { errorMessage } from "@/lib/errors";
import { canonicalMoney, formatMoney, isValidMoney } from "@/lib/money";
import type { BranchSetting, MenuItem } from "@/types/menu";
import { deleteBranchSetting, listBranchSettings, menuKeys, putBranchSetting } from "./api";

type RowProps = { branch: Branch; setting?: BranchSetting; item: MenuItem; currency?: string };

export function BranchRow({ branch, setting, item, currency }: RowProps) {
  const queryClient = useQueryClient();
  const savedAvailable = setting?.is_available ?? true;
  const savedPrice = setting?.price_override ?? "";

  const [available, setAvailable] = useState(savedAvailable);
  const [price, setPrice] = useState(savedPrice);

  const priceError = price.trim() !== "" && !isValidMoney(price) ? "Enter an amount like 950.00" : null;
  const dirty = available !== savedAvailable || canonicalMoney(price) !== canonicalMoney(savedPrice);

  const refresh = () => queryClient.invalidateQueries({ queryKey: menuKeys.all });

  const save = useMutation({
    mutationFn: () =>
      putBranchSetting(item.id, branch.id, { is_available: available, price_override: price.trim() || null }),
    onSuccess: () => {
      toast.success(`Saved for ${branch.name}`);
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  const reset = useMutation({
    mutationFn: () => deleteBranchSetting(item.id, branch.id),
    onSuccess: () => {
      toast.success(`${branch.name} now uses the default price and availability`);
      refresh();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  return (
    <li className="space-y-3 p-3">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium">{branch.name}</span>
        <div className="flex items-center gap-2 text-sm">
          <Switch checked={available} onCheckedChange={setAvailable} aria-label={`Available at ${branch.name}`} />
          <span>{available ? "Available" : "Unavailable"}</span>
        </div>
      </div>
      <div className="space-y-1">
        <Input
          inputMode="decimal"
          placeholder={`Default: ${formatMoney(item.base_price, currency)}`}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          aria-label={`Price override for ${branch.name}`}
          aria-invalid={!!priceError}
        />
        {priceError && <p className="text-sm text-destructive">{priceError}</p>}
        <p className="text-xs text-muted-foreground">Leave the price empty to use the item&apos;s normal price.</p>
      </div>
      <div className="flex gap-2">
        <Button size="sm" disabled={!dirty || !!priceError || save.isPending} onClick={() => save.mutate()}>
          {save.isPending ? "Saving..." : "Save"}
        </Button>
        {setting && (
          <Button size="sm" variant="ghost" disabled={reset.isPending} onClick={() => reset.mutate()}>
            Reset to default
          </Button>
        )}
      </div>
    </li>
  );
}

export function BranchesTab({ item, currency }: { item: MenuItem; currency?: string }) {
  const { branches, isLoading: branchesLoading } = useBranch();
  const active = branches.filter((b) => b.is_active);
  const settings = useQuery({
    queryKey: menuKeys.branchSettings(item.id),
    queryFn: () => listBranchSettings(item.id),
  });
  const byBranch = new Map((settings.data ?? []).map((s) => [s.branch_id, s]));

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Hide the item at a branch, or sell it at a different price there. Other branches are not affected.
      </p>
      {!item.is_active && (
        <Alert>
          <AlertDescription>
            This item is inactive, so it is hidden everywhere. These settings apply once you activate it.
          </AlertDescription>
        </Alert>
      )}
      {branchesLoading || settings.isLoading ? (
        <Skeleton className="h-40" />
      ) : settings.isError ? (
        <Button variant="outline" onClick={() => settings.refetch()}>
          Could not load branch settings. Try again
        </Button>
      ) : active.length === 0 ? (
        <p className="text-sm text-muted-foreground">You do not have access to any branch.</p>
      ) : (
        <ul className="divide-y rounded-md border">
          {active.map((b) => (
            <BranchRow
              key={`${b.id}:${byBranch.get(b.id)?.is_available ?? "default"}:${byBranch.get(b.id)?.price_override ?? "none"}`}
              branch={b}
              setting={byBranch.get(b.id)}
              item={item}
              currency={currency}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
