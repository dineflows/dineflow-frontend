import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ProfileTab } from "./profile-tab";

const profile = {
  name: "Ravi's Kitchen",
  slug: "ravis-kitchen",
  base_currency: "LKR",
  display_name: null,
  phone: "0112345678",
  email: null,
  address: null,
  website: null,
  logo_url: null,
};

function renderTab(canEdit: boolean) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "",
      json: async () => ({ success: true, data: profile }),
    }),
  );

  render(
    <QueryClientProvider
      client={new QueryClient({
        defaultOptions: { queries: { retry: false } },
      })}
    >
      <ProfileTab canEdit={canEdit} />
    </QueryClientProvider>,
  );
}

afterEach(() => vi.unstubAllGlobals());

describe("ProfileTab", () => {
  it("is read-only without permission", async () => {
    renderTab(false);

    expect(await screen.findByText("Ravi's Kitchen")).toBeInTheDocument();
    expect(screen.getByLabelText("Phone")).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Upload" })).not.toBeInTheDocument();
  });

  it("lets the owner edit, with Save disabled until something changes", async () => {
    renderTab(true);

    expect(await screen.findByLabelText("Phone")).toBeEnabled();
    expect(screen.getByLabelText("Phone")).toHaveValue("0112345678");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Upload" })).toBeInTheDocument();
  });
});
