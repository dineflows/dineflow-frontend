"use client";

import { MoreVertical, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { RestaurantTable, TableStatus } from "@/types/table";
import { ACTION_LABEL, NEXT_STATUSES, STATUS_LABEL, STATUS_STYLE } from "./status";

type Props = {
  table: RestaurantTable;
  canManage: boolean;
  canChangeStatus: boolean;
  busy?: boolean;
  onStatus: (status: TableStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function TableCard({ table, canManage, canChangeStatus, busy, onStatus, onEdit, onDelete }: Props) {
  return (
    <Card className={cn(!table.is_active && "opacity-60")}>
      <CardHeader className="flex-row items-start justify-between space-y-0 pb-2">
        <div>
          <CardTitle className="text-xl">{table.table_number}</CardTitle>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
            <Users className="size-4" /> {table.capacity} seats
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Badge className={cn("border-transparent", STATUS_STYLE[table.status])}>
            {STATUS_LABEL[table.status]}
          </Badge>
          {canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger>
                <Button variant="ghost" size="icon" className="size-8" aria-label="Table actions">
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={onEdit}>Edit</DropdownMenuItem>
                <DropdownMenuItem onSelect={onDelete} className="text-destructive">
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {table.waiters.length > 0 && (
          <p className="text-sm">Waiter: {table.waiters.map((w) => w.full_name).join(", ")}</p>
        )}
        {!table.is_active && <Badge variant="outline">Inactive</Badge>}
        {canChangeStatus && table.is_active && (
          <div className="flex flex-wrap gap-2">
            {NEXT_STATUSES[table.status].map((s) => (
              <Button key={s} size="sm" variant="outline" disabled={busy} onClick={() => onStatus(s)}>
                {ACTION_LABEL[s]}
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}