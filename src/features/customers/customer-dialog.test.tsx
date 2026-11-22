import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CustomerDialog } from "./customer-dialog";

function setup(onSaved = vi.fn()) {
  const created = {
    id: "c1", name: "Nimal Perera", phone: "0771234567", email: null, notes: null,
    is_active: true, created_at: "2026-01-01T00:00:00Z", addresses: [],
  };
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true, status: 201, statusText: "", json: async () => ({ success: true, data: created }),
  });
  vi.stubGlobal("fetch", fetchMock);
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { mutations: { retry: false } } })}>
      <CustomerDialog open onOpenChange={() => {}} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  return { fetchMock, onSaved };
}

afterEach(() => vi.unstubAllGlobals());

describe("CustomerDialog", () => {
  it("validates before calling the server", async () => {
    const { fetchMock } = setup();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("At least 2 characters")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid phone number (7-15 digits)")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("sends the phone as typed (the server normalises it) and reports the new customer", async () => {
    const { fetchMock, onSaved } = setup();
    await userEvent.type(screen.getByLabelText("Name"), "Nimal Perera");
    await userEvent.type(screen.getByLabelText("Phone"), "077 123 4567");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/customers");
    const body = JSON.parse(init.body as string);
    expect(body).toEqual({ name: "Nimal Perera", phone: "077 123 4567" });
  });
});
