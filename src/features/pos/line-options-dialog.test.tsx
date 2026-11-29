import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { BranchMenuItem } from "@/types/order";
import { LineOptionsDialog } from "./line-options-dialog";

const item: BranchMenuItem = {
  id: "rice",
  name: "Chicken Fried Rice",
  description: null,
  price: "950.00",
  prep_time_minutes: 15,
  available: true,
  variants: [
    {
      id: "regular",
      name: "Regular",
      price_delta: "0.00",
      is_default: true,
      sort_order: 0,
      is_active: true,
    },
    {
      id: "large",
      name: "Large",
      price_delta: "300.00",
      is_default: false,
      sort_order: 1,
      is_active: true,
    },
  ],
  add_ons: [
    { id: "cheese", name: "Extra Cheese", price: "150.00", is_active: true },
  ],
};

describe("LineOptionsDialog", () => {
  it("pre-selects the default variant", () => {
    render(
      <LineOptionsDialog
        item={item}
        currency="LKR"
        onOpenChange={() => {}}
        onAdd={() => {}}
      />,
    );
    expect(screen.getByRole("radio", { name: /Regular/ })).toBeChecked();
    expect(screen.getByRole("radio", { name: /Large/ })).not.toBeChecked();
  });

  it("builds the cart line from the choices", async () => {
    const onAdd = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <LineOptionsDialog
        item={item}
        currency="LKR"
        onOpenChange={onOpenChange}
        onAdd={onAdd}
      />,
    );

    await userEvent.click(screen.getByRole("radio", { name: /Large/ }));
    await userEvent.click(
      screen.getByRole("checkbox", { name: /Extra Cheese/ }),
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Increase quantity" }),
    );
    await userEvent.type(
      screen.getByLabelText(/Note for the kitchen/),
      "less spicy",
    );
    await userEvent.click(screen.getByRole("button", { name: "Add to order" }));

    expect(onAdd).toHaveBeenCalledWith({
      itemId: "rice",
      name: "Chicken Fried Rice",
      variantId: "large",
      variantName: "Large",
      addOnIds: ["cheese"],
      addOnNames: ["Extra Cheese"],
      quantity: 2,
      notes: "less spicy",
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("does not go below one", () => {
    render(
      <LineOptionsDialog
        item={item}
        onOpenChange={() => {}}
        onAdd={() => {}}
      />,
    );
    expect(
      screen.getByRole("button", { name: "Decrease quantity" }),
    ).toBeDisabled();
  });
});
