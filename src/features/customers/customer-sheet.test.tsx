import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CustomerSheet } from "./customer-sheet";

const perms = vi.hoisted(() => ({ manage: false }));
vi.mock("@/features/auth/can", () => ({ useCan: () => ({ can: () => perms.manage }) }));

const detail = {
  id: "c1", name: "Nimal Perera", phone: "0771234567", email: "nimal@example.com", notes: null,
  is_active: true, created_at: "2026-01-01T00:00:00Z",
  addresses: [
    { id: "a1", label: "Home", line1: "12 Lake Road", line2: null, city: "Colombo", postal_code: null, instructions: null, is_default: true },
    { id: "a2", label: "Work", line1: "99 Fort Street", line2: null, city: "Colombo", postal_code: null, instructions: "Ring twice", is_default: false },
  ],
};

function renderSheet() {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: true, status: 200, statusText: "", json: async () => ({ success: true, data: detail }) }),
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CustomerSheet customerId="c1" onOpenChange={() => {}} />
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("CustomerSheet", () => {
  it("is read-only for staff who can only view customers", async () => {
    perms.manage = false;
    renderSheet();
    expect(await screen.findByText("12 Lake Road, Colombo")).toBeInTheDocument();
    expect(screen.getByText("Default")).toBeInTheDocument();
    expect(screen.getByText(/Ring twice/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add address" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Delete customer" })).not.toBeInTheDocument();
  });

  it("offers editing to managers, and 'Make default' only on non-default addresses", async () => {
    perms.manage = true;
    renderSheet();
    expect(await screen.findByText("12 Lake Road, Colombo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add address" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit details" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Make default" })).toHaveLength(1);
  });
});
