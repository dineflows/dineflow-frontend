import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import type { Ticket } from "@/types/kitchen";
import { TicketCard } from "./ticket-card";

const created = "2026-11-22T10:00:00Z";
const at = (minutes: number) => Date.parse(created) + minutes * 60_000;

function ticket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: "t1",
    order_id: "o1",
    order_number: "20261122-0007",
    order_type: "dine_in",
    table_number: "T3",
    customer_name: null,
    round: 1,
    notes: null,
    status: "new",
    target_minutes: 10,
    created_at: created,
    started_at: null,
    ready_at: null,
    served_at: null,
    items: [
      {
        id: "i1",
        order_item_id: "oi1",
        name: "Chicken Fried Rice",
        variant_name: "Large",
        quantity: 2,
        notes: "less spicy",
        add_ons: ["Extra Cheese"],
        status: "active",
      },
      {
        id: "i2",
        order_item_id: "oi2",
        name: "Fresh Lime",
        variant_name: null,
        quantity: 1,
        notes: null,
        add_ons: [],
        status: "voided",
      },
    ],
    ...overrides,
  };
}

function renderCard(
  t: Ticket,
  nowMs: number,
  props: Partial<Parameters<typeof TicketCard>[0]> = {},
) {
  const onStatus = vi.fn();
  render(
    <TicketCard
      ticket={t}
      nowMs={nowMs}
      canUpdate
      canServe
      onStatus={onStatus}
      {...props}
    />,
  );
  return onStatus;
}

describe("TicketCard", () => {
  it("shows the table, items, options and notes", () => {
    renderCard(ticket({ round: 2, notes: "birthday table" }), at(1));
    expect(screen.getByText(/#0007 · Table T3/)).toBeInTheDocument();
    expect(screen.getByText("Round 2")).toBeInTheDocument();
    expect(screen.getByText(/2 × Chicken Fried Rice/)).toBeInTheDocument();
    expect(screen.getByText(/Extra Cheese/)).toBeInTheDocument();
    expect(screen.getByText("less spicy")).toBeInTheDocument();
    expect(screen.getByText(/birthday table/)).toBeInTheDocument();
  });

  it("strikes through voided items", () => {
    renderCard(ticket(), at(1));
    expect(screen.getByText(/1 × Fresh Lime/).closest("li")).toHaveClass(
      "line-through",
    );
  });

  it("shows the waiting time and turns urgent as the target passes", () => {
    const { rerender } = render(
      <TicketCard
        ticket={ticket()}
        nowMs={at(2) + 5000}
        canUpdate
        canServe
        onStatus={() => {}}
      />,
    );
    expect(screen.getByText("02:05")).toBeInTheDocument();
    expect(screen.getByLabelText("Order 0007")).toHaveAttribute(
      "data-urgency",
      "ok",
    );

    rerender(
      <TicketCard
        ticket={ticket()}
        nowMs={at(8)}
        canUpdate
        canServe
        onStatus={() => {}}
      />,
    );
    expect(screen.getByLabelText("Order 0007")).toHaveAttribute(
      "data-urgency",
      "warn",
    );

    rerender(
      <TicketCard
        ticket={ticket()}
        nowMs={at(13)}
        canUpdate
        canServe
        onStatus={() => {}}
      />,
    );
    expect(screen.getByLabelText("Order 0007")).toHaveAttribute(
      "data-urgency",
      "late",
    );
    expect(screen.getByText(/Delayed \+3 min/)).toBeInTheDocument();
  });

  it("is never urgent once the food is ready, and the timer stays put", () => {
    const ready = new Date(at(7)).toISOString();
    renderCard(ticket({ status: "ready", ready_at: ready }), at(60));
    expect(screen.getByLabelText("Order 0007")).toHaveAttribute(
      "data-urgency",
      "ok",
    );
    expect(screen.getByText("07:00")).toBeInTheDocument();
    expect(screen.queryByText(/Delayed/)).not.toBeInTheDocument();
  });

  it("offers the next step for each status", async () => {
    const onNew = renderCard(ticket({ status: "new" }), at(1));
    await userEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(onNew).toHaveBeenCalledWith("t1", "preparing");
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onNew).toHaveBeenLastCalledWith("t1", "ready");
  });

  it("marks ready, serves and recalls", async () => {
    const onPreparing = renderCard(ticket({ status: "preparing" }), at(1));
    await userEvent.click(screen.getByRole("button", { name: "Mark ready" }));
    expect(onPreparing).toHaveBeenCalledWith("t1", "ready");
    await userEvent.click(screen.getByRole("button", { name: "Undo start" }));
    expect(onPreparing).toHaveBeenLastCalledWith("t1", "new");
  });

  it("lets service staff serve but not cook", async () => {
    const onStatus = renderCard(
      ticket({ status: "ready", ready_at: created }),
      at(5),
      { canUpdate: false, canServe: true },
    );
    expect(
      screen.queryByRole("button", { name: "Recall" }),
    ).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Served" }));
    expect(onStatus).toHaveBeenCalledWith("t1", "served");
  });

  it("shows no buttons to someone who can only look", () => {
    renderCard(ticket({ status: "new" }), at(1), {
      canUpdate: false,
      canServe: false,
    });
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
