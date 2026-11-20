import { describe, expect, it } from "vitest";
import { canonicalMoney, formatMoney, isValidMoney } from "./money";

describe("isValidMoney", () => {
  it("accepts plain amounts", () => {
    for (const v of ["0", "950", "950.5", "950.50", " 12.00 "]) expect(isValidMoney(v)).toBe(true);
  });
  it("rejects everything else", () => {
    for (const v of ["", "-1", "10.505", "abc", "1e5", "1,000", "123456789", ".5"]) expect(isValidMoney(v)).toBe(false);
  });
});

describe("formatMoney", () => {
  it("includes the amount and currency", () => {
    const text = formatMoney("950.5", "LKR");
    expect(text).toContain("950.50");
    expect(text).toMatch(/LKR|Rs/);
  });
  it("falls back to the raw amount without a currency", () => {
    expect(formatMoney("950.50")).toBe("950.50");
  });
});

describe("canonicalMoney", () => {
  it("makes equal amounts comparable", () => {
    expect(canonicalMoney("1100")).toBe(canonicalMoney("1100.00"));
    expect(canonicalMoney(" 5.5 ")).toBe("5.50");
    expect(canonicalMoney("abc")).toBe("abc");
  });
});