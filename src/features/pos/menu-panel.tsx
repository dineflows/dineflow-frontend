"use client";

import { useState } from "react";
import { ImageIcon } from "lucide-react";

import { AuthImage } from "@/components/auth-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { BranchMenu, BranchMenuItem } from "@/types/order";

type Props = { menu: BranchMenu; onPick: (item: BranchMenuItem) => void };

export function MenuPanel({ menu, onPick }: Props) {
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();

  const items = menu.categories
    .filter((c) => category === "all" || c.id === category)
    .flatMap((c) => c.items.map((i) => ({ item: i, category: c.name })))
    .filter(({ item }) => item.name.toLowerCase().includes(term));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={category === "all" ? "default" : "outline"}
          onClick={() => setCategory("all")}
        >
          All
        </Button>
        {menu.categories.map((c) => (
          <Button
            key={c.id}
            size="sm"
            variant={category === c.id ? "default" : "outline"}
            onClick={() => setCategory(c.id)}
          >
            {c.name}
          </Button>
        ))}
        <Input
          className="ml-auto w-full max-w-56"
          placeholder="Search menu"
          aria-label="Search menu"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {menu.categories.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          The menu is empty. Add categories and items in Menu.
        </p>
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No items match.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map(({ item, category: categoryName }) => (
            <button
              key={item.id}
              type="button"
              disabled={!item.available}
              onClick={() => onPick(item)}
              className={cn(
                "flex gap-3 rounded-lg border p-2 text-left transition hover:bg-accent",
                !item.available && "cursor-not-allowed opacity-50",
              )}
            >
              <div className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
                <AuthImage
                  key={item.image_url ?? item.id}
                  src={item.image_url ?? null}
                  alt={item.name}
                  className="size-full object-cover"
                  fallback={
                    <ImageIcon
                      className="size-5 text-muted-foreground"
                      aria-hidden
                    />
                  }
                />
              </div>
              <div className="min-w-0 space-y-0.5">
                <p className="truncate font-medium">{item.name}</p>
                <p className="text-sm">
                  {formatMoney(item.price, menu.currency)}
                </p>
                <div className="flex flex-wrap gap-1">
                  {category === "all" && (
                    <span className="text-xs text-muted-foreground">
                      {categoryName}
                    </span>
                  )}
                  {!item.available && (
                    <Badge variant="outline">Unavailable</Badge>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
