import { describe, expect, it } from "vitest";
import { planFor, type LiveEvent } from "./events";

const event = (type: string, extra: Partial<LiveEvent> = {}): LiveEvent => ({
  id: "e1",
  type,
  branch_id: "b1",
  order_number: "20261122-0007",
  table_number: "T3",
  at: "2026-11-22T10:00:00Z",
  ...extra,
});
const can =
  (...codes: string[]) =>
  (code: string) =>
    codes.includes(code);

describe("planFor", () => {
  it("refreshes orders, POS, kitchen and tables for order and kitchen events", () => {
    const plan = planFor(event("order.confirmed"), can(), "b1");
    expect(plan.invalidate).toEqual([
      ["orders"],
      ["pos"],
      ["kitchen"],
      ["tables", "b1"],
    ]);
    expect(plan.toast).toBeUndefined();
    expect(plan.sound).toBeUndefined();
  });

  it("only refreshes orders for payments", () => {
    expect(planFor(event("payment.received"), can(), "b1").invalidate).toEqual([
      ["orders"],
    ]);
  });

  it("beeps in the kitchen for a new ticket, silently for everyone else", () => {
    expect(
      planFor(event("kitchen.ticket_created"), can("kitchen.view"), "b1").sound,
    ).toBe("new");
    expect(
      planFor(event("kitchen.ticket_created"), can("order.create"), "b1").sound,
    ).toBeUndefined();
  });

  it("tells service staff when food is ready, with the table", () => {
    const plan = planFor(
      event("kitchen.ticket_ready"),
      can("order.create"),
      "b1",
    );
    expect(plan.toast).toEqual({
      kind: "success",
      message: "#0007 · Table T3 is ready",
    });
    expect(plan.sound).toBe("ready");
    expect(
      planFor(event("kitchen.ticket_ready"), can("kitchen.view"), "b1").toast,
    ).toBeUndefined();
  });

  it("warns the kitchen about cancellations and voided items", () => {
    const cancelled = planFor(
      event("order.cancelled"),
      can("kitchen.view"),
      "b1",
    );
    expect(cancelled.toast?.kind).toBe("warning");
    expect(cancelled.sound).toBe("alert");
    expect(
      planFor(event("order.item_voided"), can("kitchen.view"), "b1").toast
        ?.message,
    ).toMatch(/removed from #0007/);
    expect(
      planFor(event("order.cancelled"), can("order.create"), "b1").toast,
    ).toBeUndefined();
  });

  it("copes with events that carry no order details", () => {
    const plan = planFor(
      event("order.cancelled", {
        order_number: undefined,
        table_number: undefined,
      }),
      can("kitchen.view"),
      "b1",
    );
    expect(plan.toast?.message).toBe("An order was cancelled");
  });
});
