import { describe, expect, it } from "vitest";
import { normalizePhone, normalizeSearch } from "./phone";

describe("normalizePhone", () => {
  it("removes separators", () => {
    expect(normalizePhone("077 123 4567")).toBe("0771234567");
    expect(normalizePhone("(077)-123.4567")).toBe("0771234567");
    expect(normalizePhone("+94 77 123 4567")).toBe("+94771234567");
  });
  it("rejects invalid numbers", () => {
    for (const v of ["", "12ab", "123", "+", "0771234567890123456", "077+1234567"]) {
      expect(normalizePhone(v)).toBeNull();
    }
  });
});

describe("normalizeSearch", () => {
  it("cleans phone-like queries", () => {
    expect(normalizeSearch(" 077 123-4 ")).toBe("0771234");
  });
  it("leaves names alone", () => {
    expect(normalizeSearch("  Nimal Perera ")).toBe("Nimal Perera");
    expect(normalizeSearch("Room 12")).toBe("Room 12");
  });
});