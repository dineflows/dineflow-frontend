"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { formatMoney } from "@/lib/money";
import type { BranchMenuItem } from "@/types/order";
import { MAX_QTY, type NewLine } from "./cart";

type Props = {
  item: BranchMenuItem;
  currency?: string;
  onOpenChange: (open: boolean) => void;
  onAdd: (line: NewLine) => void;
};

export function LineOptionsDialog({
  item,
  currency,
  onOpenChange,
  onAdd,
}: Props) {
  const defaultVariantId =
    (item.variants.find((v) => v.is_default) ?? item.variants[0])?.id ?? null;

  const [variantId, setVariantId] = useState<string | null>(defaultVariantId);
  const [addOnIds, setAddOnIds] = useState<string[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  function submit() {
    const variant = item.variants.find((v) => v.id === variantId) ?? null;
    const chosen = item.add_ons.filter((a) => addOnIds.includes(a.id));

    onAdd({
      itemId: item.id,
      name: item.name,
      variantId: variant?.id ?? null,
      variantName: variant?.name ?? null,
      addOnIds: chosen.map((a) => a.id),
      addOnNames: chosen.map((a) => a.name),
      quantity,
      notes,
    });

    onOpenChange(false);
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{item.name}</DialogTitle>
          <DialogDescription>
            {formatMoney(item.price, currency)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          {item.variants.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Choose one</legend>
              <RadioGroup
                value={variantId ?? undefined}
                onValueChange={setVariantId}
              >
                {item.variants.map((v) => (
                  <div key={v.id} className="flex items-center gap-2">
                    <RadioGroupItem value={v.id} id={`variant-${v.id}`} />
                    <Label
                      htmlFor={`variant-${v.id}`}
                      className="flex flex-1 justify-between font-normal"
                    >
                      <span>{v.name}</span>
                      {Number(v.price_delta) > 0 && (
                        <span className="text-muted-foreground">
                          + {formatMoney(v.price_delta, currency)}
                        </span>
                      )}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </fieldset>
          )}

          {item.add_ons.length > 0 && (
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium">Add-ons</legend>
              {item.add_ons.map((a) => (
                <div key={a.id} className="flex items-center gap-2">
                  <Checkbox
                    id={`addon-${a.id}`}
                    checked={addOnIds.includes(a.id)}
                    onCheckedChange={(on) =>
                      setAddOnIds((ids) =>
                        on === true
                          ? [...ids, a.id]
                          : ids.filter((x) => x !== a.id),
                      )
                    }
                  />
                  <Label
                    htmlFor={`addon-${a.id}`}
                    className="flex flex-1 justify-between font-normal"
                  >
                    <span>{a.name}</span>
                    <span className="text-muted-foreground">
                      + {formatMoney(a.price, currency)}
                    </span>
                  </Label>
                </div>
              ))}
            </fieldset>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="line-notes">Note for the kitchen (optional)</Label>
            <Input
              id="line-notes"
              maxLength={200}
              placeholder="Less spicy"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Quantity</span>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Decrease quantity"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => q - 1)}
              >
                <Minus className="size-4" />
              </Button>
              <span className="w-6 text-center" aria-live="polite">
                {quantity}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Increase quantity"
                disabled={quantity >= MAX_QTY}
                onClick={() => setQuantity((q) => q + 1)}
              >
                <Plus className="size-4" />
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" onClick={submit}>
            Add to order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}