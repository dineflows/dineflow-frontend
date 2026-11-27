import { describe, expect, it } from "vitest";
import { addDays, presetRange, rangeError, shortDay, todayIn } from "./dates";

describe("todayIn", () => {
  const now = new Date("2026-11-22T20:00:00Z");

  it("uses the branch's time zone", () => {
    expect(todayIn("UTC", now)).toBe("2026-11-22");
    expect(todayIn("Asia/Colombo", now)).toBe("2026-11-23"); // already past midnight there
  });

  it("falls back for an unknown time zone", () => {
    expect(todayIn("Mars/Phobos", now)).toBe("2026-11-22");
  });
});

describe("addDays", () => {
  it("crosses month and year ends", () => {
    expect(addDays("2026-11-30", 1)).toBe("2026-12-01");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("presetRange", () => {
  it("builds each preset from today", () => {
    expect(presetRange("today", "2026-11-22")).toEqual({
      from: "2026-11-22",
      to: "2026-11-22",
    });
    expect(presetRange("yesterday", "2026-11-22")).toEqual({
      from: "2026-11-21",
      to: "2026-11-21",
    });
    expect(presetRange("last7", "2026-11-22")).toEqual({
      from: "2026-11-16",
      to: "2026-11-22",
    });
    expect(presetRange("last30", "2026-11-22")).toEqual({
      from: "2026-10-24",
      to: "2026-11-22",
    });
    expect(presetRange("month", "2026-11-22")).toEqual({
      from: "2026-11-01",
      to: "2026-11-22",
    });
  });
});

describe("rangeError", () => {
  it("accepts a good range and explains a bad one", () => {
    expect(rangeError("2026-11-01", "2026-11-30")).toBeNull();
    expect(rangeError("", "2026-11-30")).toMatch(/both dates/);
    expect(rangeError("2026-11-30", "2026-11-01")).toMatch(/before/);
    expect(rangeError("2024-01-01", "2026-01-01")).toMatch(/366/);
  });
});

describe("shortDay", () => {
  it("drops the year", () => expect(shortDay("2026-11-22")).toBe("11-22"));
});
