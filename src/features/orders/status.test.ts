import { describe, expect, it } from "vitest";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABEL,
  ORDER_STATUS_STYLE,
  PAYMENT_STATUS_LABEL,
  isOpenStatus,
} from "./status";

describe("order status helpers", () => {
  it("has a label and style for every status", () => {
    for (const s of ORDER_STATUSES) {
      expect(ORDER_STATUS_LABEL[s]).toBeTruthy();
      expect(ORDER_STATUS_STYLE[s]).toBeTruthy();
    }
    expect(Object.keys(PAYMENT_STATUS_LABEL)).toHaveLength(4);
  });

  it("knows which orders are still open", () => {
    expect(ORDER_STATUSES.filter(isOpenStatus)).toEqual([
      "pending",
      "confirmed",
      "preparing",
      "ready",
    ]);
  });
});
