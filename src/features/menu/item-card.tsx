"use client";

import { ImageIcon, MoreVertical } from "lucide-react";

import { AuthImage } from "@/components/auth-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { MenuItem } from "@/types/menu";

type Props = {
  item: MenuItem;
  categoryName?: string;
  currency?: string;
  canManage: boolean;
  onOptions?: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function ItemCard({ item, categoryName, currency, canManage, onOptions, onEdit, onDelete }: Props) {
  return (
    <Card className={cn("overflow-hidden", !item.is_active && "opacity-60")}>
      <div className="flex aspect-video items-center justify-center bg-muted">
        <AuthImage
          key={item.image_url}
          src={item.image_url}
          alt={item.name}
          className="size-full object-cover"
          fallback={<ImageIcon className="size-8 text-muted-foreground" aria-hidden />}
        />
      </div>
      <div className="space-y-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-medium leading-tight">{item.name}</h3>
          {canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon" className="-mr-2 -mt-1 size-8 shrink-0" aria-label={`Actions for ${item.name}`} />
                }
              >
                <MoreVertical className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {onOptions && <DropdownMenuItem onSelect={onOptions}>Options</DropdownMenuItem>}
                <DropdownMenuItem onSelect={onEdit}>Edit</DropdownMenuItem>
                <DropdownMenuItem onSelect={onDelete} className="text-destructive">
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <p className="text-sm font-semibold">{formatMoney(item.base_price, currency)}</p>
        {categoryName && <p className="text-xs text-muted-foreground">{categoryName}</p>}
        <div className="flex flex-wrap gap-1 pt-1">
          {!item.is_active && <Badge variant="outline">Inactive</Badge>}
          <Badge variant="secondary">{item.prep_time_minutes} min</Badge>
        </div>
      </div>
    </Card>
  );
}