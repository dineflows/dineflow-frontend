import { describe, expect, it } from "vitest";
import { formatPlain, fromCents, splitShare, toCents } from "./money";

describe("toCents / fromCents", () => {
  it("converts without floating point errors", () => {
    expect(toCents("950")).toBe(95000);
    expect(toCents("950.5")).toBe(95050);
    expect(toCents("0.07")).toBe(7);
    expect(toCents("0.1")).toBe(10);
    expect(toCents(" 3622.50 ")).toBe(362250);
    expect(fromCents(362250)).toBe("3622.50");
    expect(fromCents(7)).toBe("0.07");
    expect(fromCents(-250)).toBe("-2.50");
  });

  it("round-trips", () => {
    for (const v of ["0.00", "0.01", "19.99", "1000.00", "99999999.99"])
      expect(fromCents(toCents(v)!)).toBe(v);
  });

  it("rejects anything else", () => {
    for (const v of [
      "",
      "abc",
      "-5",
      "10.505",
      "1e3",
      "1,000",
      ".5",
      "12345678901",
    ])
      expect(toCents(v)).toBeNull();
  });
});

describe("splitShare", () => {
  it("rounds a share up but never above the balance", () => {
    expect(splitShare(362250, 3)).toBe(120750);
    expect(splitShare(10000, 3)).toBe(3334);
    expect(splitShare(100, 5)).toBe(20);
    expect(splitShare(1, 4)).toBe(1);
    expect(splitShare(5000, 1)).toBe(5000);
  });

  it("lets the last people pay what is left, so the total is always exact", () => {
    let balance = 10000;
    let people = 3;
    const paid: number[] = [];
    while (people > 0) {
      const share = splitShare(balance, people);
      paid.push(share);
      balance -= share;
      people--;
    }
    expect(balance).toBe(0);
    expect(paid).toEqual([3334, 3333, 3333]);
  });
});

describe("formatPlain", () => {
  it("always shows two decimals", () => {
    expect(formatPlain("1400")).toMatch(/1.?400\.00/);
    expect(formatPlain("0.5")).toBe("0.50");
    expect(formatPlain("abc")).toBe("abc");
  });
});
