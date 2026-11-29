import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it("quotes commas, quotes and line breaks", () => {
    expect(csvCell("plain")).toBe("plain");
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("two\nlines")).toBe('"two\nlines"');
  });

  it("stops spreadsheet formulas but keeps real numbers", () => {
    expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`);
    expect(csvCell("+1+1")).toBe("'+1+1");
    expect(csvCell("-5.00")).toBe("-5.00");
    expect(csvCell(-5)).toBe("-5");
  });
});

describe("toCsv", () => {
  it("joins headers and rows with CRLF", () => {
    expect(
      toCsv(
        ["Name", "Qty"],
        [
          ["Rice, large", 2],
          ["Lime", 3],
        ],
      ),
    ).toBe('Name,Qty\r\n"Rice, large",2\r\nLime,3');
  });
});
