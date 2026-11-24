"use client";

import { Minus, Plus, Trash2 } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Quote } from "@/types/order";
import type { CartLine } from "./cart";

type Props = {
  lines: CartLine[];
  quote?: Quote;
  quoteError: string | null;
  updating: boolean;
  currency?: string;
  onQty: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  onClear: () => void;
  children?: React.ReactNode; // action buttons
};

export function CartPanel({
  lines,
  quote,
  quoteError,
  updating,
  currency,
  onQty,
  onRemove,
  onClear,
  children,
}: Props) {
  // Prices always come from the server quote. Show a line total only when it belongs to this line.
  const lineTotal = (line: CartLine, index: number) => {
    const q = quote?.lines[index];
    return quote &&
      quote.lines.length === lines.length &&
      q?.menu_item_id === line.itemId
      ? q.line_total
      : null;
  };

  return (
    <section className="space-y-4 rounded-lg border p-4" aria-label="Cart">
      <div className="flex items-center justify-between">
        <h2 className="font-medium">New items</h2>
        {lines.length > 0 && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            Clear
          </Button>
        )}
      </div>

      {lines.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Tap menu items to add them.
        </p>
      ) : (
        <ul className="divide-y">
          {lines.map((l, i) => {
            const total = lineTotal(l, i);
            return (
              <li key={l.key} className="space-y-2 py-3 first:pt-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium leading-tight">
                      {l.name}
                      {l.variantName ? (
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          · {l.variantName}
                        </span>
                      ) : null}
                    </p>
                    {l.addOnNames.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        + {l.addOnNames.join(", ")}
                      </p>
                    )}
                    {l.notes && (
                      <p className="text-xs italic text-muted-foreground">
                        “{l.notes}”
                      </p>
                    )}
                  </div>
                  <p
                    className={cn("shrink-0 text-sm", updating && "opacity-50")}
                  >
                    {total ? formatMoney(total, currency) : "–"}
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-7"
                      aria-label={`Decrease ${l.name}`}
                      onClick={() => onQty(l.key, l.quantity - 1)}
                    >
                      <Minus className="size-3" />
                    </Button>
                    <span className="w-6 text-center text-sm">
                      {l.quantity}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-7"
                      aria-label={`Increase ${l.name}`}
                      onClick={() => onQty(l.key, l.quantity + 1)}
                    >
                      <Plus className="size-3" />
                    </Button>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-destructive"
                    aria-label={`Remove ${l.name}`}
                    onClick={() => onRemove(l.key)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {quoteError && (
        <Alert variant="destructive">
          <AlertDescription>{quoteError}</AlertDescription>
        </Alert>
      )}

      {quote && lines.length > 0 && !quoteError && (
        <dl className={cn("space-y-1 text-sm", updating && "opacity-60")}>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd>{formatMoney(quote.subtotal, currency)}</dd>
          </div>
          {Number(quote.discount) > 0 && (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Discount</dt>
              <dd>- {formatMoney(quote.discount, currency)}</dd>
            </div>
          )}
          {quote.tax_name && (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">
                {quote.tax_name} {quote.tax_rate_percent}%
                {quote.tax_inclusive ? " (included)" : ""}
              </dt>
              <dd>{formatMoney(quote.tax, currency)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t pt-2 text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatMoney(quote.total, currency)}</dd>
          </div>
        </dl>
      )}

      {children && <div className="flex flex-col gap-2">{children}</div>}
    </section>
  );
}
