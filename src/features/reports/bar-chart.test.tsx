import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { BarChart } from "./bar-chart";

const heights = () =>
  screen.getAllByTestId("bar").map((b) => (b as HTMLElement).style.height);

describe("BarChart", () => {
  it("scales bars to the biggest value", () => {
    render(
      <BarChart
        ariaLabel="Sales"
        data={[
          { label: "a", value: 100 },
          { label: "b", value: 50 },
          { label: "c", value: 0 },
        ]}
      />,
    );
    expect(screen.getByRole("img", { name: "Sales" })).toBeInTheDocument();
    expect(heights()).toEqual(["100%", "50%", "0%"]);
  });

  it("copes with all zeros", () => {
    render(
      <BarChart
        ariaLabel="Sales"
        data={[
          { label: "a", value: 0 },
          { label: "b", value: 0 },
        ]}
      />,
    );
    expect(heights()).toEqual(["0%", "0%"]);
  });

  it("shows only some labels on a long series", () => {
    const data = Array.from({ length: 30 }, (_, i) => ({
      label: `d${i}`,
      value: i,
    }));
    render(<BarChart ariaLabel="Sales" data={data} />);
    expect(screen.getByText("d0")).toBeInTheDocument();
    expect(screen.queryByText("d1")).not.toBeInTheDocument();
    expect(screen.getByText("d3")).toBeInTheDocument();
  });

  it("renders nothing for no data", () => {
    render(<BarChart ariaLabel="Empty" data={[]} />);
    expect(screen.queryAllByTestId("bar")).toHaveLength(0);
  });
});
