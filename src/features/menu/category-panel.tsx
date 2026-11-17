"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { MoreVertical, Plus } from "lucide-react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { errorMessage } from "@/lib/errors";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/menu";
import { deleteCategory, menuKeys } from "./api";
import { CategoryDialog } from "./category-dialog";

type Props = {
  categories: Category[];
  counts: Map<string, number>;
  total: number;
  selected: string; // "all" or a category id
  onSelect: (id: string) => void;
  canManage: boolean;
};

function Entry({ active, label, count, onClick }: { active: boolean; label: string; count: number; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-1 items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-accent",
        active && "bg-accent font-medium",
      )}
    >
      <span className="truncate">{label}</span>
      <span className="text-xs text-muted-foreground">{count}</span>
    </button>
  );
}

export function CategoryPanel({ categories, counts, total, selected, onSelect, canManage }: Props) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<{ open: boolean; category: Category | null }>({ open: false, category: null });
  const [deleting, setDeleting] = useState<Category | null>(null);

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: (_, id) => {
      toast.success("Category deleted");
      if (selected === id) onSelect("all");
      setDeleting(null);
      queryClient.invalidateQueries({ queryKey: menuKeys.all });
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  return (
    <aside className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium text-muted-foreground">Categories</h2>
        {canManage && (
          <Button size="sm" variant="ghost" onClick={() => setDialog({ open: true, category: null })}>
            <Plus className="size-4" /> Add
          </Button>
        )}
      </div>

      <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Categories">
        <div className="flex">
          <Entry active={selected === "all"} label="All items" count={total} onClick={() => onSelect("all")} />
        </div>
        {categories.map((c) => (
          <div key={c.id} className="flex items-center">
            <Entry
              active={selected === c.id}
              label={c.name}
              count={counts.get(c.id) ?? 0}
              onClick={() => onSelect(c.id)}
            />
            {!c.is_active && <Badge variant="outline" className="mr-1">Hidden</Badge>}
            {canManage && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="ghost" size="icon" className="size-8 shrink-0" aria-label={`Actions for ${c.name}`} />
                  }
                >
                  <MoreVertical className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setDialog({ open: true, category: c })}>Edit</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setDeleting(c)} className="text-destructive">
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        ))}
      </nav>

      <CategoryDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        category={dialog.category}
      />

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deleting?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              A category that still has items cannot be deleted. Move or delete its items first, or hide the
              category with Edit.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && deleteMutation.mutate(deleting.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </aside>
  );
}