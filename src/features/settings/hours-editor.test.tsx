import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import type { Hours } from "@/types/settings";
import { HoursEditor } from "./hours-editor";

function Harness({ errors = {} }: { errors?: Record<string, string> }) {
  const [hours, setHours] = useState<Hours>({});

  return (
    <>
      <HoursEditor value={hours} onChange={setHours} errors={errors} />
      <output data-testid="json">{JSON.stringify(hours)}</output>
    </>
  );
}

describe("HoursEditor", () => {
  it("opens a day with default hours and closes it again", async () => {
    render(<Harness />);

    expect(screen.queryByLabelText("Monday opens 1")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("switch", { name: "Monday open" }));

    expect(screen.getByLabelText("Monday opens 1")).toHaveValue("09:00");
    expect(screen.getByLabelText("Monday closes 1")).toHaveValue("22:00");

    await userEvent.click(screen.getByRole("switch", { name: "Monday open" }));

    expect(screen.queryByLabelText("Monday opens 1")).not.toBeInTheDocument();
  });

  it("supports up to three periods per day", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole("switch", { name: "Saturday open" }));
    await userEvent.click(screen.getByRole("button", { name: "Add period" }));

    expect(screen.getByLabelText("Saturday opens 2")).toHaveValue("18:00");

    await userEvent.click(screen.getByRole("button", { name: "Add period" }));

    expect(screen.queryByRole("button", { name: "Add period" })).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: "Remove Saturday period 3" }),
    );

    expect(screen.getByRole("button", { name: "Add period" })).toBeInTheDocument();
  });

  it("copies Monday to every day", async () => {
    render(<Harness />);

    await userEvent.click(screen.getByRole("switch", { name: "Monday open" }));
    await userEvent.click(screen.getByRole("button", { name: "Copy Monday to all days" }));

    expect(screen.getByLabelText("Sunday opens 1")).toHaveValue("09:00");
  });

  it("shows validation messages", () => {
    render(<Harness errors={{ tue: "Opening periods must not overlap" }} />);

    expect(screen.getByText("Opening periods must not overlap")).toBeInTheDocument();
  });
});
