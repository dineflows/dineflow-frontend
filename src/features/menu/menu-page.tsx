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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useCan } from "@/features/auth/can";
import { useBaseCurrency } from "@/features/profile/use-profile";
import { errorMessage } from "@/lib/errors";
import type { MenuItem } from "@/types/menu";
import { deleteItem, listCategories, listItems, menuKeys } from "./api";
import { CategoryPanel } from "./category-panel";
import { ItemCard } from "./item-card";
import { ItemDialog } from "./item-dialog";
import { ItemOptionsSheet } from "./item-options-sheet";

export function MenuPage() {
  const { can } = useCan();
  const canManage = can("menu.manage");
  const currency = useBaseCurrency();
  const queryClient = useQueryClient();

  const categoriesQuery = useQuery({ queryKey: menuKeys.categories, queryFn: listCategories });
  const itemsQuery = useQuery({ queryKey: menuKeys.items, queryFn: listItems });

  const [selected, setSelected] = useState("all");
  const [search, setSearch] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; item: MenuItem | null }>({ open: false, item: null });
  const [deleting, setDeleting] = useState<MenuItem | null>(null);
  const [optionsItemId, setOptionsItemId] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteItem(id),
    onSuccess: () => {
      toast.success("Item deleted");
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: menuKeys.all });
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  // Staff who can only view the menu do not see hidden categories.
  const categories = (categoriesQuery.data ?? []).filter((c) => canManage || c.is_active);
  const allItems = itemsQuery.data ?? [];
  const optionsItem = allItems.find((i) => i.id === optionsItemId) ?? null;
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const counts = new Map<string, number>();
  for (const i of allItems) counts.set(i.category_id, (counts.get(i.category_id) ?? 0) + 1);

  // A deleted category falls back to "All items".
  const activeCategory = selected === "all" || categories.some((c) => c.id === selected) ? selected : "all";
  const term = search.trim().toLowerCase();
  const visible = allItems.filter(
    (i) =>
      categoryName.has(i.category_id) &&
      (activeCategory === "all" || i.category_id === activeCategory) &&
      (i.is_active || (canManage && showInactive)) &&
      i.name.toLowerCase().includes(term),
  );

  const loading = categoriesQuery.isLoading || itemsQuery.isLoading;
  const failed = categoriesQuery.isError || itemsQuery.isError;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Menu</h1>
          <p className="text-sm text-muted-foreground">Categories and items for all branches.</p>
        </div>
        {canManage && (
          <Button disabled={categories.length === 0} onClick={() => setDialog({ open: true, item: null })}>
            <Plus className="size-4" /> Add item
          </Button>
        )}
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
          <Skeleton className="h-48" />
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-52" />
            ))}
          </div>
        </div>
      ) : failed ? (
        <div className="space-y-3">
          <p className="text-sm">Could not load the menu.</p>
          <Button
            variant="outline"
            onClick={() => {
              categoriesQuery.refetch();
              itemsQuery.refetch();
            }}
          >
            Try again
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-[16rem_1fr]">
          <CategoryPanel
            categories={categories}
            counts={counts}
            total={allItems.filter((i) => categoryName.has(i.category_id)).length}
            selected={activeCategory}
            onSelect={setSelected}
            canManage={canManage}
          />

          <section className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <Input
                className="max-w-xs"
                placeholder="Search items"
                aria-label="Search items"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {canManage && (
                <div className="flex items-center gap-2">
                  <Switch id="show_inactive" checked={showInactive} onCheckedChange={setShowInactive} />
                  <Label htmlFor="show_inactive" className="text-sm">
                    Show inactive
                  </Label>
                </div>
              )}
            </div>

            {categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {canManage ? "Create a category first, then add items to it." : "The menu is empty."}
              </p>
            ) : visible.length === 0 ? (
              <p className="text-sm text-muted-foreground">No items to show.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {visible.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    categoryName={activeCategory === "all" ? categoryName.get(item.category_id) : undefined}
                    currency={currency}
                    canManage={canManage}
                    onEdit={() => setDialog({ open: true, item })}
                    onDelete={() => setDeleting(item)}
                    onOptions={() => setOptionsItemId(item.id)}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      <ItemDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        categories={categories}
        defaultCategoryId={activeCategory === "all" ? undefined : activeCategory}
        item={dialog.item}
      />

      <ItemOptionsSheet item={optionsItem} onOpenChange={(open) => !open && setOptionsItemId(null)} />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Items that were already ordered cannot be deleted. Switch them to inactive in Edit instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && deleteMutation.mutate(deleting.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}