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
import { Skeleton } from "@/components/ui/skeleton";
import { useCan } from "@/features/auth/can";
import { useBranch } from "@/features/branches/branch-context";
import { cn } from "@/lib/utils";
import { errorMessage } from "@/lib/errors";
import type { RestaurantTable, TableStatus } from "@/types/table";
import { deleteTable, listTables, setTableStatus, tableKeys, tableSummary } from "./api";
import { STATUSES, STATUS_LABEL, STATUS_STYLE } from "./status";
import { TableCard } from "./table-card";
import { TableFormDialog } from "./table-form-dialog";

const REFRESH_MS = 15_000; // live updates over WebSocket arrive with the kitchen phase

export function TablesPage() {
  const { branch } = useBranch();
  const { can } = useCan();
  const queryClient = useQueryClient();
  const branchId = branch?.id ?? "";
  const canManage = can("table.manage");
  const canChangeStatus = can("table.manage", "order.create");

  const [filter, setFilter] = useState<TableStatus | "all">("all");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<RestaurantTable | null>(null);
  const [deleting, setDeleting] = useState<RestaurantTable | null>(null);

  const tables = useQuery({
    queryKey: tableKeys.all(branchId),
    queryFn: () => listTables(branchId),
    enabled: !!branchId,
    refetchInterval: REFRESH_MS,
  });
  const summary = useQuery({
    queryKey: tableKeys.summary(branchId),
    queryFn: () => tableSummary(branchId),
    enabled: !!branchId,
    refetchInterval: REFRESH_MS,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: tableKeys.all(branchId) });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TableStatus }) => setTableStatus(id, status),
    onSuccess: refresh,
    onError: (err) => {
      toast.error(errorMessage(err));
      refresh(); // someone else may have changed it
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteTable(id),
    onSuccess: () => {
      toast.success("Table deleted");
      setDeleting(null);
      refresh();
    },
    onError: (err) => {
      toast.error(errorMessage(err));
      setDeleting(null);
    },
  });

  const visible = (tables.data ?? []).filter((t) => filter === "all" || t.status === filter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Tables</h1>
          <p className="text-sm text-muted-foreground">{branch?.name ?? "Loading branch..."}</p>
        </div>
        {canManage && branch && (
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Add table
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant={filter === "all" ? "default" : "outline"} onClick={() => setFilter("all")}>
          All{summary.data ? ` (${summary.data.total})` : ""}
        </Button>
        {STATUSES.map((s) => (
          <Button
            key={s}
            size="sm"
            variant="outline"
            className={cn(filter === s && STATUS_STYLE[s])}
            onClick={() => setFilter(filter === s ? "all" : s)}
          >
            {STATUS_LABEL[s]}
            {summary.data ? ` (${summary.data[s]})` : ""}
          </Button>
        ))}
      </div>

      {tables.isLoading || !branch ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : tables.isError ? (
        <div className="space-y-3">
          <p className="text-sm">Could not load tables.</p>
          <Button variant="outline" onClick={() => tables.refetch()}>
            Try again
          </Button>
        </div>
      ) : visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {tables.data?.length ? "No tables with this status." : "No tables yet."}
          {canManage && !tables.data?.length ? " Use “Add table” to create the first one." : ""}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((t) => (
            <TableCard
              key={t.id}
              table={t}
              canManage={canManage}
              canChangeStatus={canChangeStatus}
              busy={statusMutation.isPending && statusMutation.variables?.id === t.id}
              onStatus={(status) => statusMutation.mutate({ id: t.id, status })}
              onEdit={() => setEditing(t)}
              onDelete={() => setDeleting(t)}
            />
          ))}
        </div>
      )}

      {branch && (
        <>
          <TableFormDialog open={creating} onOpenChange={setCreating} branchId={branch.id} />
          <TableFormDialog
            open={!!editing}
            onOpenChange={(open) => !open && setEditing(null)}
            branchId={branch.id}
            table={editing}
          />
        </>
      )}

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete table {deleting?.table_number}?</AlertDialogTitle>
            <AlertDialogDescription>
              Tables with order history cannot be deleted. Use Edit to keep them but stop using them.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && deleteMutation.mutate(deleting.id)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}