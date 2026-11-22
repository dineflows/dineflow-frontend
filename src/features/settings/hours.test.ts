import { describe, expect, it } from "vitest";
import { cleanHours, sameHours, validateHours } from "./hours";

describe("validateHours", () => {
  it("accepts valid hours, including split days", () => {
    expect(validateHours({})).toEqual({});

    expect(
      validateHours({
        mon: [{ open: "09:00", close: "22:00" }],
        sat: [
          { open: "10:00", close: "15:00" },
          { open: "18:00", close: "23:30" },
        ],
      }),
    ).toEqual({});
  });

  it("reports problems per day", () => {
    const errors = validateHours({
      mon: [{ open: "22:00", close: "09:00" }],
      tue: [
        { open: "09:00", close: "14:00" },
        { open: "13:00", close: "18:00" },
      ],
      wed: [{ open: "", close: "10:00" }],
      thu: [{ open: "09:00", close: "09:00" }],
      fri: [
        { open: "01:00", close: "02:00" },
        { open: "03:00", close: "04:00" },
        { open: "05:00", close: "06:00" },
        { open: "07:00", close: "08:00" },
      ],
    });

    expect(Object.keys(errors).sort()).toEqual([
      "fri",
      "mon",
      "thu",
      "tue",
      "wed",
    ]);
  });
});

describe("cleanHours / sameHours", () => {
  it("drops closed days", () => {
    expect(
      cleanHours({
        mon: [],
        tue: [{ open: "09:00", close: "10:00" }],
      }),
    ).toEqual({
      tue: [{ open: "09:00", close: "10:00" }],
    });
  });

  it("ignores empty days and key order when comparing", () => {
    expect(
      sameHours(
        {
          tue: [{ open: "09:00", close: "10:00" }],
          mon: [],
        },
        {
          tue: [{ open: "09:00", close: "10:00" }],
        },
      ),
    ).toBe(true);

    expect(
      sameHours(
        { mon: [{ open: "09:00", close: "10:00" }] },
        {},
      ),
    ).toBe(false);
  });
});
