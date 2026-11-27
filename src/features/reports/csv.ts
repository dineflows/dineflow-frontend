/** One CSV cell. Text that starts like a formula gets a leading apostrophe so Excel will not run it. */
export function csvCell(value: string | number): string {
  let s = String(value);
  if (
    typeof value === "string" &&
    /^[=+\-@]/.test(s) &&
    Number.isNaN(Number(s))
  )
    s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(headers: string[], rows: (string | number)[][]): string {
  return [headers, ...rows]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
}

/** Starts a download in the browser. The BOM makes Excel read UTF-8 correctly. */
export function downloadCsv(filename: string, content: string): void {
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
