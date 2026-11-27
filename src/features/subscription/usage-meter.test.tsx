import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UsageMeter } from "./usage-meter";

describe("UsageMeter", () => {
  it("shows used and limit with a progress bar", () => {
    render(<UsageMeter label="Branches" used={1} limit={3} unit="branches" />);
    const bar = screen.getByRole("progressbar", { name: "Branches" });
    expect(bar).toHaveAttribute("aria-valuenow", "1");
    expect(bar).toHaveAttribute("aria-valuemax", "3");
    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(screen.queryByText(/Limit reached/)).not.toBeInTheDocument();
  });

  it("warns near the limit and blocks at it", () => {
    const { rerender } = render(
      <UsageMeter label="Tables" used={9} limit={10} unit="tables" />,
    );
    expect(
      screen.getByText(/Almost at the limit for tables/),
    ).toBeInTheDocument();
    rerender(<UsageMeter label="Tables" used={10} limit={10} unit="tables" />);
    expect(
      screen.getByText(/Limit reached: no more tables/),
    ).toBeInTheDocument();
  });

  it("handles unlimited", () => {
    render(
      <UsageMeter
        label="Orders this month"
        used={4200}
        limit={null}
        unit="orders per month"
      />,
    );
    expect(screen.getByText("4,200 / Unlimited")).toBeInTheDocument();
    expect(screen.queryByText(/Limit reached/)).not.toBeInTheDocument();
  });
});
