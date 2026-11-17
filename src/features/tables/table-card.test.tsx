import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { RestaurantTable } from "@/types/table";
import { TableCard } from "./table-card";

const table: RestaurantTable = {
  id: "1", branch_id: "b", table_number: "T1", capacity: 4, status: "available", is_active: true, waiters: [],
};

const noop = () => {};

describe("TableCard", () => {
  it("shows the actions the user is allowed to use", () => {
    const { rerender } = render(
      <TableCard table={table} canManage={false} canChangeStatus onStatus={noop} onEdit={noop} onDelete={noop} />,
    );
    expect(screen.getByRole("button", { name: "Reserve" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Seat guests" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Table actions" })).not.toBeInTheDocument();

    rerender(
      <TableCard table={table} canManage canChangeStatus={false} onStatus={noop} onEdit={noop} onDelete={noop} />,
    );
    expect(screen.queryByRole("button", { name: "Reserve" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Table actions" })).toBeInTheDocument();
  });

  it("reports the chosen status", async () => {
    const onStatus = vi.fn();
    render(<TableCard table={table} canManage={false} canChangeStatus onStatus={onStatus} onEdit={noop} onDelete={noop} />);
    await userEvent.click(screen.getByRole("button", { name: "Seat guests" }));
    expect(onStatus).toHaveBeenCalledWith("occupied");
  });
});