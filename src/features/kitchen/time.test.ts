import { describe, expect, it } from "vitest";
import {
  delayedMinutes,
  formatClock,
  ticketElapsedSeconds,
  urgencyOf,
} from "./time";

const created = "2026-11-22T10:00:00Z";
const at = (seconds: number) => Date.parse(created) + seconds * 1000;

describe("ticketElapsedSeconds", () => {
  it("counts from creation while the ticket is open", () => {
    expect(
      ticketElapsedSeconds(
        { status: "new", created_at: created, ready_at: null },
        at(125),
      ),
    ).toBe(125);
    expect(
      ticketElapsedSeconds(
        { status: "preparing", created_at: created, ready_at: null },
        at(600),
      ),
    ).toBe(600);
  });

  it("stops at the moment the food was ready", () => {
    const ready = new Date(at(480)).toISOString();
    expect(
      ticketElapsedSeconds(
        { status: "ready", created_at: created, ready_at: ready },
        at(9999),
      ),
    ).toBe(480);
  });

  it("never goes negative, even with a clock a bit behind", () => {
    expect(
      ticketElapsedSeconds(
        { status: "new", created_at: created, ready_at: null },
        at(-30),
      ),
    ).toBe(0);
  });
});

describe("urgencyOf", () => {
  it("is ok, then warn from 75%, then late after the target", () => {
    expect(urgencyOf(0, 10)).toBe("ok");
    expect(urgencyOf(449, 10)).toBe("ok");
    expect(urgencyOf(450, 10)).toBe("warn");
    expect(urgencyOf(600, 10)).toBe("warn");
    expect(urgencyOf(601, 10)).toBe("late");
  });
});

describe("delayedMinutes / formatClock", () => {
  it("counts whole minutes past the target", () => {
    expect(delayedMinutes(500, 10)).toBe(0);
    expect(delayedMinutes(600 + 59, 10)).toBe(0);
    expect(delayedMinutes(600 + 60, 10)).toBe(1);
    expect(delayedMinutes(1800, 10)).toBe(20);
  });

  it("formats minutes and seconds", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(725)).toBe("12:05");
    expect(formatClock(6005)).toBe("100:05");
  });
});
