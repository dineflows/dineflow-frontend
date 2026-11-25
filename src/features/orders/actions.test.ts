import { describe, expect, it } from "vitest";
import type { OrderStatus, PaymentStatus } from "@/types/order";
import { canVoidItems, orderActions } from "./actions";

const everything = () => true;
const nothing = () => false;
const only =
  (...codes: string[]) =>
  (...asked: string[]) =>
    asked.some((c) => codes.includes(c));

const order = (
  status: OrderStatus,
  payment_status: PaymentStatus = "unpaid",
  paid = "0.00",
) => ({ status, payment_status, paid });
const ids = (
  o: ReturnType<typeof order>,
  can: Parameters<typeof orderActions>[1],
) => orderActions(o, can).map((a) => a.id);

describe("orderActions", () => {
  it("offers the next step for each status", () => {
    expect(ids(order("pending"), everything)).toEqual(["confirm", "cancel"]);
    expect(ids(order("confirmed"), everything)).toEqual([
      "preparing",
      "cancel",
    ]);
    expect(ids(order("preparing"), everything)).toEqual(["ready", "cancel"]);
    expect(ids(order("ready", "paid", "100.00"), everything)).toEqual([
      "complete",
      "cancel",
    ]);
  });

  it("offers nothing for finished orders", () => {
    expect(ids(order("completed", "paid", "10.00"), everything)).toEqual([]);
    expect(ids(order("cancelled"), everything)).toEqual([]);
  });

  it("respects permissions", () => {
    expect(ids(order("pending"), nothing)).toEqual([]);
    // A waiter can send and cancel held orders, but not cancel orders the kitchen already has.
    const waiter = only("order.create");
    expect(ids(order("pending"), waiter)).toEqual(["confirm", "cancel"]);
    expect(ids(order("confirmed"), waiter)).toEqual([]);
    // Kitchen staff can move orders along but not cancel or complete them.
    const kitchen = only("kitchen.update");
    expect(ids(order("confirmed"), kitchen)).toEqual(["preparing"]);
    expect(ids(order("ready"), kitchen)).toEqual([]);
  });

  it("only allows completing a fully paid order", () => {
    const unpaid = orderActions(
      order("ready", "partial", "50.00"),
      everything,
    ).find((a) => a.id === "complete");
    expect(unpaid?.disabledReason).toMatch(/fully paid/);
    const paid = orderActions(
      order("ready", "paid", "100.00"),
      everything,
    ).find((a) => a.id === "complete");
    expect(paid?.disabledReason).toBeUndefined();
  });

  it("blocks cancelling while money is taken", () => {
    const cancel = orderActions(
      order("confirmed", "partial", "50.00"),
      everything,
    ).find((a) => a.id === "cancel");
    expect(cancel?.disabledReason).toMatch(/Refund/);
    const free = orderActions(order("confirmed"), everything).find(
      (a) => a.id === "cancel",
    );
    expect(free?.disabledReason).toBeUndefined();
  });
});

describe("canVoidItems", () => {
  it("needs permission, an open order and more than one active item", () => {
    expect(canVoidItems("confirmed", 2, everything)).toBe(true);
    expect(canVoidItems("confirmed", 1, everything)).toBe(false);
    expect(canVoidItems("completed", 3, everything)).toBe(false);
    expect(canVoidItems("confirmed", 3, nothing)).toBe(false);
  });
});
