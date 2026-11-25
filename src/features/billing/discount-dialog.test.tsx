import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DiscountDialog } from "./discount-dialog";

const order = {
  id: "o1",
  branch_id: "b1",
  subtotal: "3150.00",
  currency: "LKR",
};

function setup() {
  const fetchMock = vi
    .fn()
    .mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "",
      json: async () => ({ success: true, data: {} }),
    });
  vi.stubGlobal("fetch", fetchMock);
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { mutations: { retry: false } } })
      }
    >
      <DiscountDialog open onOpenChange={() => {}} order={order} />
    </QueryClientProvider>,
  );
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("DiscountDialog", () => {
  it("needs a valid value and a reason", async () => {
    const fetchMock = setup();
    await userEvent.click(
      screen.getByRole("button", { name: "Apply discount" }),
    );
    expect(screen.getByText(/percentage above 0/)).toBeInTheDocument();
    expect(screen.getByText(/Enter a reason/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects a fixed discount above the subtotal", async () => {
    setup();
    await userEvent.click(screen.getByRole("radio", { name: "Fixed amount" }));
    await userEvent.type(screen.getByLabelText("Value"), "4000");
    await userEvent.type(screen.getByLabelText("Reason"), "service issue");
    await userEvent.click(
      screen.getByRole("button", { name: "Apply discount" }),
    );
    expect(
      screen.getByText(/cannot be more than the subtotal/),
    ).toBeInTheDocument();
  });

  it("sends the discount", async () => {
    const fetchMock = setup();
    await userEvent.type(screen.getByLabelText("Value"), "10");
    await userEvent.type(screen.getByLabelText("Reason"), "regular customer");
    await userEvent.click(
      screen.getByRole("button", { name: "Apply discount" }),
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("/api/v1/orders/o1/discount");
    expect(init.method).toBe("PUT");
    expect(JSON.parse(init.body as string)).toEqual({
      type: "percent",
      value: "10",
      reason: "regular customer",
    });
  });
});
