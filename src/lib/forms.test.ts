import { describe, expect, it } from "vitest";
import { safeNext, slugify } from "./forms";

describe("safeNext", () => {
  it("allows relative paths", () => expect(safeNext("/orders?x=1")).toBe("/orders?x=1"));

  it("blocks external and protocol-relative URLs", () => {
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "", null]) {
      expect(safeNext(bad)).toBe("/");
    }
  });
});

describe("slugify", () => {
  it("makes url-safe slugs", () => {
    expect(slugify("  Ravi's Café & Grill! ")).toBe("ravi-s-caf-grill");
  });
});
