import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { MenuItem } from "@/types/menu";
import { ItemCard } from "./item-card";

const item: MenuItem = {
  id: "1", category_id: "c", name: "Chicken Fried Rice", description: null, base_price: "950.00",
  prep_time_minutes: 15, sort_order: 0, is_active: true, image_url: null,
};
const noop = () => {};

describe("ItemCard", () => {
  it("shows the name and price", () => {
    render(<ItemCard item={item} currency="LKR" canManage={false} onEdit={noop} onDelete={noop} />);
    expect(screen.getByText("Chicken Fried Rice")).toBeInTheDocument();
    expect(screen.getByText(/950\.00/)).toBeInTheDocument();
  });

  it("only offers edit actions to managers", () => {
    const { rerender } = render(<ItemCard item={item} canManage={false} onEdit={noop} onDelete={noop} />);
    expect(screen.queryByRole("button", { name: /Actions for/ })).not.toBeInTheDocument();
    rerender(<ItemCard item={item} canManage onEdit={noop} onDelete={noop} />);
    expect(screen.getByRole("button", { name: /Actions for/ })).toBeInTheDocument();
  });

  async function clickItemAction(action: "Options" | "Edit" | "Delete") {
    const user = userEvent.setup();
    const onOptions = vi.fn();
    const onEdit = vi.fn();
    const onDelete = vi.fn();
    render(<ItemCard item={item} canManage onOptions={onOptions} onEdit={onEdit} onDelete={onDelete} />);

    const trigger = screen.getByRole("button", { name: "Actions for Chicken Fried Rice" });
    await user.click(trigger);
    await user.click(await screen.findByRole("menuitem", { name: action }));
    return { onOptions, onEdit, onDelete };
  }

  it("runs the options action when selected", async () => {
    const { onOptions } = await clickItemAction("Options");
    expect(onOptions).toHaveBeenCalledOnce();
  });

  it("runs the edit action when selected", async () => {
    const { onEdit } = await clickItemAction("Edit");
    expect(onEdit).toHaveBeenCalledOnce();
  });

  it("runs the delete action when selected", async () => {
    const { onDelete } = await clickItemAction("Delete");
    expect(onDelete).toHaveBeenCalledOnce();
  });

  it("marks inactive items", () => {
    render(<ItemCard item={{ ...item, is_active: false }} canManage onEdit={noop} onDelete={noop} />);
    expect(screen.getByText("Inactive")).toBeInTheDocument();
  });
});