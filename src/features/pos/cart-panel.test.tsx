import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Quote } from "@/types/order";
import type { CartLine } from "./cart";
import { CartPanel } from "./cart-panel";

const lines: CartLine[] = [
  {
    key: "k1",
    itemId: "rice",
    name: "Fried Rice",
    variantId: "large",
    variantName: "Large",
    addOnIds: ["c"],
    addOnNames: ["Extra Cheese"],
    quantity: 2,
    notes: "less spicy",
  },
  {
    key: "k2",
    itemId: "lime",
    name: "Fresh Lime",
    variantId: null,
    variantName: null,
    addOnIds: [],
    addOnNames: [],
    quantity: 1,
    notes: "",
  },
];

const quote: Quote = {
  branch_id: "b",
  currency: "LKR",
  subtotal: "3150.00",
  discount: "0.00",
  tax_name: "VAT",
  tax_rate_percent: "15.00",
  tax_inclusive: false,
  tax: "472.50",
  total: "3622.50",
  lines: [
    {
      menu_item_id: "rice",
      name: "Fried Rice",
      variant_id: "large",
      variant_name: "Large",
      quantity: 2,
      unit_price: "1400.00",
      line_total: "2800.00",
      add_ons: [],
      notes: "",
    },
    {
      menu_item_id: "lime",
      name: "Fresh Lime",
      variant_id: null,
      variant_name: null,
      quantity: 1,
      unit_price: "350.00",
      line_total: "350.00",
      add_ons: [],
      notes: "",
    },
  ],
};

const noop = () => {};

describe("CartPanel", () => {
  it("shows the lines and the totals calculated by the server", () => {
    render(
      <CartPanel
        lines={lines}
        quote={quote}
        quoteError={null}
        updating={false}
        currency="LKR"
        onQty={noop}
        onRemove={noop}
        onClear={noop}
      />,
    );
    expect(screen.getByText("Fried Rice")).toBeInTheDocument();
    expect(screen.getByText(/Extra Cheese/)).toBeInTheDocument();
    expect(screen.getByText(/less spicy/)).toBeInTheDocument();
    expect(screen.getByText(/2,?800\.00/)).toBeInTheDocument();
    expect(screen.getByText(/VAT 15\.00%/)).toBeInTheDocument();
    expect(screen.getByText(/3,?622\.50/)).toBeInTheDocument();
  });

  it("shows no price for lines the quote does not cover yet", () => {
    render(
      <CartPanel
        lines={lines.slice(0, 1)}
        quote={quote}
        quoteError={null}
        updating
        currency="LKR"
        onQty={noop}
        onRemove={noop}
        onClear={noop}
      />,
    );
    expect(screen.queryByText(/2,?800\.00/)).not.toBeInTheDocument();
  });

  it("shows the server's message when a line cannot be sold", () => {
    render(
      <CartPanel
        lines={lines}
        quoteError="Fresh Lime is not available"
        updating={false}
        onQty={noop}
        onRemove={noop}
        onClear={noop}
      />,
    );
    expect(screen.getByText("Fresh Lime is not available")).toBeInTheDocument();
    expect(screen.queryByText("Total")).not.toBeInTheDocument();
  });

  it("reports quantity changes and removal", async () => {
    const onQty = vi.fn();
    const onRemove = vi.fn();
    render(
      <CartPanel
        lines={lines}
        quote={quote}
        quoteError={null}
        updating={false}
        onQty={onQty}
        onRemove={onRemove}
        onClear={noop}
      />,
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Increase Fried Rice" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Decrease Fresh Lime" }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Remove Fresh Lime" }),
    );
    expect(onQty).toHaveBeenNthCalledWith(1, "k1", 3);
    expect(onQty).toHaveBeenNthCalledWith(2, "k2", 0);
    expect(onRemove).toHaveBeenCalledWith("k2");
  });

  it("renders the action buttons it is given", () => {
    render(
      <CartPanel
        lines={lines}
        quote={quote}
        quoteError={null}
        updating={false}
        onQty={noop}
        onRemove={noop}
        onClear={noop}
      >
        <button>Send to kitchen</button>
      </CartPanel>,
    );
    expect(
      screen.getByRole("button", { name: "Send to kitchen" }),
    ).toBeInTheDocument();
  });
});
