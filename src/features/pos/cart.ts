import type { CartItemPayload } from "./api";

export const MAX_LINES = 50;
export const MAX_QTY = 99;

export type CartLine = {
  key: string;
  itemId: string;
  name: string;
  variantId: string | null;
  variantName: string | null;
  addOnIds: string[];
  addOnNames: string[];
  quantity: number;
  notes: string;
};
export type NewLine = Omit<CartLine, "key">;

/** Same dish with the same options and note is one line, so the quantity just goes up. */
export function lineKey(l: NewLine): string {
  return [
    l.itemId,
    l.variantId ?? "",
    [...l.addOnIds].sort().join(","),
    l.notes.trim(),
  ].join("|");
}

export type CartAction =
  | { type: "add"; line: NewLine }
  | { type: "setQty"; key: string; quantity: number }
  | { type: "remove"; key: string }
  | { type: "clear" };

const clampQty = (n: number) => Math.min(MAX_QTY, Math.max(1, Math.trunc(n)));

export function cartReducer(state: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case "add": {
      const key = lineKey(action.line);
      if (state.some((l) => l.key === key)) {
        return state.map((l) =>
          l.key === key
            ? {
                ...l,
                quantity: Math.min(
                  MAX_QTY,
                  l.quantity + clampQty(action.line.quantity),
                ),
              }
            : l,
        );
      }
      if (state.length >= MAX_LINES) return state;
      return [
        ...state,
        {
          ...action.line,
          key,
          notes: action.line.notes.trim(),
          quantity: clampQty(action.line.quantity),
        },
      ];
    }
    case "setQty":
      if (action.quantity <= 0)
        return state.filter((l) => l.key !== action.key);
      return state.map((l) =>
        l.key === action.key
          ? { ...l, quantity: clampQty(action.quantity) }
          : l,
      );
    case "remove":
      return state.filter((l) => l.key !== action.key);
    case "clear":
      return [];
  }
}

export function toPayload(lines: CartLine[]): CartItemPayload[] {
  return lines.map((l) => ({
    menu_item_id: l.itemId,
    ...(l.variantId ? { variant_id: l.variantId } : {}),
    add_on_ids: l.addOnIds,
    quantity: l.quantity,
    ...(l.notes ? { notes: l.notes } : {}),
  }));
}

/** Changes whenever the cart content changes (used for the quote cache and the idempotency key). */
export function signature(lines: CartLine[]): string {
  return JSON.stringify(lines.map((l) => [l.key, l.quantity]));
}

export function countItems(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}
