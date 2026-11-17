import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Category } from "@/types/menu";
import { ItemDialog } from "./item-dialog";

const categories: Category[] = [{ id: "c1", name: "Rice", description: null, sort_order: 0, is_active: true }];

function renderDialog() {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    statusText: "",
    json: async () => ({ success: true, data: { base_currency: "LKR" } }),
  });
  vi.stubGlobal("fetch", fetchMock);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ItemDialog open onOpenChange={() => {}} categories={categories} />
    </QueryClientProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("ItemDialog", () => {
  it("validates the form before calling the server", async () => {
    const fetchMock = renderDialog();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("At least 2 characters")).toBeInTheDocument();
    expect(screen.getByText("Enter an amount like 950 or 950.50")).toBeInTheDocument();
    // Only the profile (currency) lookup happened, nothing was saved.
    expect(fetchMock.mock.calls.every(([url]) => String(url).includes("/settings/profile"))).toBe(true);
  });

  it("rejects a price with more than two decimals", async () => {
    renderDialog();
    await userEvent.type(screen.getByLabelText("Name"), "Fried Rice");
    await userEvent.type(screen.getByLabelText(/^Price/), "10.505");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter an amount like 950 or 950.50")).toBeInTheDocument();
  });
});