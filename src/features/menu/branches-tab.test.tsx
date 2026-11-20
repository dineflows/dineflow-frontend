import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import type { MenuItem } from "@/types/menu";
import { BranchRow } from "./branches-tab";

const item: MenuItem = {
  id: "i",
  category_id: "c",
  name: "Rice",
  description: null,
  base_price: "950.00",
  prep_time_minutes: 10,
  sort_order: 0,
  is_active: true,
  image_url: null,
};
const branch = { id: "b1", name: "Main", currency: "LKR", timezone: "Asia/Colombo", is_active: true };

function renderRow(setting?: Parameters<typeof BranchRow>[0]["setting"]) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ul>
        <BranchRow branch={branch} setting={setting} item={item} currency="LKR" />
      </ul>
    </QueryClientProvider>,
  );
}

describe("BranchRow", () => {
  it("enables Save only when something changed and the price is valid", async () => {
    renderRow();
    const save = screen.getByRole("button", { name: "Save" });
    const input = screen.getByLabelText("Price override for Main");
    expect(save).toBeDisabled();

    await userEvent.type(input, "10.505");
    expect(screen.getByText("Enter an amount like 950.00")).toBeInTheDocument();
    expect(save).toBeDisabled();

    await userEvent.clear(input);
    await userEvent.type(input, "1100");
    expect(save).toBeEnabled();
  });

  it("treats 1100 and 1100.00 as the same saved price", () => {
    renderRow({ menu_item_id: "i", branch_id: "b1", is_available: true, price_override: "1100.00" });
    expect(screen.getByLabelText("Price override for Main")).toHaveValue("1100.00");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Reset to default" })).toBeInTheDocument();
  });

  it("lets the user mark the item unavailable", async () => {
    renderRow();
    await userEvent.click(screen.getByRole("switch", { name: "Available at Main" }));
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });
});
