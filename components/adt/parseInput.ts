/** Parse a small integer from a text field; returns null if invalid or out of range. */
export function parseIntInput(raw: string, min = -999, max = 999): number | null {
  const s = raw.trim();
  if (!/^-?\d+$/.test(s)) return null;
  const n = Number(s);
  return n < min || n > max ? null : n;
}
