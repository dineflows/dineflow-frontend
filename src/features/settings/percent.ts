export function isValidPercent(value: string): boolean {
  const v = value.trim();
  return /^\d{1,3}(\.\d{1,2})?$/.test(v) && Number(v) <= 100;
}
