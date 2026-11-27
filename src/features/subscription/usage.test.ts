import { describe, expect, it } from "vitest";
import { limitText, meterState, usagePercent } from "./usage";

describe("usagePercent", () => {
  it("is a rounded percentage, capped at 100", () => {
    expect(usagePercent(1, 3)).toBe(33);
    expect(usagePercent(3, 3)).toBe(100);
    expect(usagePercent(5, 3)).toBe(100);
    expect(usagePercent(0, 10)).toBe(0);
  });

  it("has no percentage for unlimited, and copes with a zero limit", () => {
    expect(usagePercent(500, null)).toBeNull();
    expect(usagePercent(0, 0)).toBe(0);
    expect(usagePercent(2, 0)).toBe(100);
  });
});

describe("meterState", () => {
  it("is ok, warn from 80%, full at the limit", () => {
    expect(meterState(7, 10)).toBe("ok");
    expect(meterState(8, 10)).toBe("warn");
    expect(meterState(9, 10)).toBe("warn");
    expect(meterState(10, 10)).toBe("full");
    expect(meterState(12, 10)).toBe("full");
    expect(meterState(999, null)).toBe("unlimited");
    expect(meterState(0, 0)).toBe("full");
  });
});

describe("limitText", () => {
  it("describes limits", () => {
    expect(limitText(10, "branches")).toBe("Up to 10 branches");
    expect(limitText(null, "tables")).toBe("Unlimited tables");
  });
});
