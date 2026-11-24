import { describe, expect, it } from "vitest";
import {
  MAX_LINES,
  MAX_QTY,
  cartReducer,
  countItems,
  lineKey,
  signature,
  toPayload,
  type CartLine,
  type NewLine,
} from "./cart";

const rice: NewLine = {
  itemId: "rice",
  name: "Fried Rice",
  variantId: "large",
  variantName: "Large",
  addOnIds: ["cheese"],
  addOnNames: ["Extra Cheese"],
  quantity: 1,
  notes: "",
};
const lime: NewLine = {
  itemId: "lime",
  name: "Fresh Lime",
  variantId: null,
  variantName: null,
  addOnIds: [],
  addOnNames: [],
  quantity: 1,
  notes: "",
};

const add = (state: CartLine[], line: NewLine) =>
  cartReducer(state, { type: "add", line });

describe("cartReducer", () => {
  it("merges the same dish with the same options", () => {
    const state = add(add([], rice), { ...rice, quantity: 2 });
    expect(state).toHaveLength(1);
    expect(state[0].quantity).toBe(3);
  });

  it("keeps different options or notes on separate lines", () => {
    let state = add([], rice);
    state = add(state, {
      ...rice,
      variantId: "regular",
      variantName: "Regular",
    });
    state = add(state, { ...rice, notes: "less spicy" });
    state = add(state, { ...rice, addOnIds: [], addOnNames: [] });
    expect(state).toHaveLength(4);
  });

  it("treats add-ons in any order as the same line", () => {
    expect(lineKey({ ...rice, addOnIds: ["a", "b"] })).toBe(
      lineKey({ ...rice, addOnIds: ["b", "a"] }),
    );
  });

  it("changes and removes quantities", () => {
    let state = add(add([], rice), lime);
    state = cartReducer(state, {
      type: "setQty",
      key: state[0].key,
      quantity: 4,
    });
    expect(state[0].quantity).toBe(4);
    state = cartReducer(state, {
      type: "setQty",
      key: state[0].key,
      quantity: 0,
    });
    expect(state.map((l) => l.itemId)).toEqual(["lime"]);
    state = cartReducer(state, { type: "remove", key: state[0].key });
    expect(state).toEqual([]);
  });

  it("never goes above the maximum quantity", () => {
    let state = add([], { ...rice, quantity: MAX_QTY });
    state = add(state, { ...rice, quantity: 5 });
    expect(state[0].quantity).toBe(MAX_QTY);
    state = cartReducer(state, {
      type: "setQty",
      key: state[0].key,
      quantity: 500,
    });
    expect(state[0].quantity).toBe(MAX_QTY);
  });

  it("refuses more lines than the server accepts", () => {
    let state: CartLine[] = [];
    for (let i = 0; i < MAX_LINES + 5; i++)
      state = add(state, { ...lime, itemId: `item-${i}` });
    expect(state).toHaveLength(MAX_LINES);
  });

  it("clears", () => {
    expect(cartReducer(add([], rice), { type: "clear" })).toEqual([]);
  });
});

describe("payload and signature", () => {
  it("builds the API payload without empty optional fields", () => {
    const state = add(add([], rice), {
      ...lime,
      quantity: 2,
      notes: " no ice ",
    });
    expect(toPayload(state)).toEqual([
      {
        menu_item_id: "rice",
        variant_id: "large",
        add_on_ids: ["cheese"],
        quantity: 1,
      },
      { menu_item_id: "lime", add_on_ids: [], quantity: 2, notes: "no ice" },
    ]);
  });

  it("changes the signature when anything in the cart changes", () => {
    const a = add([], rice);
    const b = cartReducer(a, { type: "setQty", key: a[0].key, quantity: 2 });
    expect(signature(a)).not.toBe(signature(b));
    expect(signature(a)).toBe(signature(add([], rice)));
    expect(countItems(b)).toBe(2);
  });
});
