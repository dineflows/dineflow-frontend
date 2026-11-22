import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { Variant } from "@/types/menu";
import { VariantsTab } from "./variants-tab";

const variants: Variant[] = [
  { id: "1", name: "Regular", price_delta: "0.00", is_default: false, sort_order: 0, is_active: true },
  { id: "2", name: "Large", price_delta: "300.00", is_default: true, sort_order: 1, is_active: true },
];

function renderTab(list: Variant[]) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <VariantsTab itemId="item" variants={list} currency="LKR" />
    </QueryClientProvider>,
  );
}

describe("VariantsTab", () => {
  it("shows prices, the default marker and only offers 'Make default' for the others", () => {
    renderTab(variants);
    expect(screen.getByText("No extra charge")).toBeInTheDocument();
    expect(screen.getByText(/300\.00/)).toBeInTheDocument();
    expect(screen.getByText("Default")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Make default" })).toHaveLength(1);
  });

  it("explains the empty state", () => {
    renderTab([]);
    expect(screen.getByText(/No variants/)).toBeInTheDocument();
  });
});
