import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ReasonDialog } from "./reason-dialog";

function setup(onConfirm = vi.fn()) {
  render(
    <ReasonDialog
      open
      onOpenChange={() => {}}
      title="Cancel order"
      description="This cannot be undone."
      confirmLabel="Cancel order"
      onConfirm={onConfirm}
    />,
  );
  return onConfirm;
}

describe("ReasonDialog", () => {
  it("asks for a reason before confirming", async () => {
    const onConfirm = setup();
    await userEvent.click(screen.getByRole("button", { name: "Cancel order" }));
    expect(screen.getByText("Enter at least 3 characters")).toBeInTheDocument();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("confirms with the trimmed reason", async () => {
    const onConfirm = setup();
    await userEvent.type(screen.getByLabelText("Reason"), "  customer left  ");
    await userEvent.click(screen.getByRole("button", { name: "Cancel order" }));
    expect(onConfirm).toHaveBeenCalledWith("customer left");
  });

  it("clears the reason when reopened", async () => {
    const props = {
      onOpenChange: vi.fn(),
      title: "Cancel order",
      description: "This cannot be undone.",
      confirmLabel: "Cancel order",
      onConfirm: vi.fn(),
    };
    const { rerender } = render(<ReasonDialog {...props} open />);
    const input = screen.getByLabelText("Reason");
    await userEvent.type(input, "customer left");

    rerender(<ReasonDialog {...props} open={false} />);
    rerender(<ReasonDialog {...props} open />);

    expect(screen.getByLabelText("Reason")).toHaveValue("");
  });
});
