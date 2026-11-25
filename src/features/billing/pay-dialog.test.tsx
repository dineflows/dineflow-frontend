import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PayDialog } from "./pay-dialog";

const order = {
  id: "o1",
  branch_id: "b1",
  balance: "2622.50",
  currency: "LKR",
};

function setup() {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 201,
    statusText: "",
    json: async () => ({
      success: true,
      data: { payment: { amount: "2622.50", change: "0.00" }, order: {} },
    }),
  });
  vi.stubGlobal("fetch", fetchMock);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <PayDialog open onOpenChange={() => {}} order={order} />
    </QueryClientProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("PayDialog", () => {
  it("starts with cash and the full balance", () => {
    setup();
    expect(screen.getByRole("radio", { name: "Cash" })).toBeChecked();
    expect(screen.getByLabelText("Amount")).toHaveValue("2622.50");
  });

  it("shows the change to give for cash", async () => {
    setup();
    await userEvent.type(screen.getByLabelText(/Cash handed over/), "3000");
    expect(screen.getByText(/Change to give/)).toHaveTextContent(/377\.50/);
  });

  it("blocks an amount above the balance", async () => {
    setup();
    const amount = screen.getByLabelText("Amount");
    fireEvent.change(amount, { target: { value: "5000" } });
    expect(amount).toHaveValue("5000");
    expect(
      await screen.findByText(/more than the balance/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Pay/ })).toBeDisabled();
  });

  it("fills in a share when splitting", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Use 1/2" }));
    expect(screen.getByLabelText("Amount")).toHaveValue("1311.25");
  });

  it("pays once, with an idempotency key and without empty fields", async () => {
    const fetchMock = setup();
    await userEvent.click(screen.getByRole("button", { name: /^Pay/ }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/orders/o1/payments");
    expect(new Headers(init.headers).get("Idempotency-Key")).toMatch(/\S{8,}/);
    expect(JSON.parse(init.body as string)).toEqual({
      method: "cash",
      amount: "2622.50",
    });
  });
});
