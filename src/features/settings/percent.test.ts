import { describe, expect, it } from "vitest";
import { isValidPercent } from "./percent";

describe("isValidPercent", () => {
  it("accepts normal rates", () => {
    for (const v of ["0", "15", "12.5", "7.25", "100", "100.00", " 8 "]) {
      expect(isValidPercent(v)).toBe(true);
    }
  });

  it("rejects invalid rates", () => {
    for (const v of [
      "", "101", "100.01", "15.555", "-1",
      "abc", "1e2", "1,5", ".5",
    ]) {
      expect(isValidPercent(v)).toBe(false);
    }
  });
});
