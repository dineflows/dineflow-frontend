import { describe, expect, it } from "vitest";
import { NEXT_STATUSES, STATUSES } from "./status";

describe("table status transitions", () => {
  it("never transitions a status to itself", () => {
    for (const s of STATUSES) expect(NEXT_STATUSES[s]).not.toContain(s);
  });

  it("lets every status be left and entered", () => {
    for (const s of STATUSES) {
      expect(NEXT_STATUSES[s].length).toBeGreaterThan(0);
      expect(STATUSES.some((from) => NEXT_STATUSES[from].includes(s))).toBe(true);
    }
  });
});