import { describe, expect, it } from "vitest";
import { formatDateTime, formatTime } from "./datetime";

describe("formatTime", () => {
  it("uses the given time zone", () => {
    expect(formatTime("2026-01-01T10:30:00Z", "UTC")).toMatch(/10:30/);
    expect(formatTime("2026-01-01T10:30:00Z", "Asia/Colombo")).toMatch(
      /4:00|16:00/,
    );
  });

  it("returns the input for something that is not a date", () => {
    expect(formatTime("not a date")).toBe("not a date");
    expect(formatDateTime("nope")).toBe("nope");
  });

  it("survives an unknown time zone", () => {
    expect(formatDateTime("2026-01-01T10:30:00Z", "Mars/Phobos")).not.toBe("");
  });
});
