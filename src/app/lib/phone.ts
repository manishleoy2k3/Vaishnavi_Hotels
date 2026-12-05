export function normalizePhoneNumber(value: string): string | null {
  const compact = value.trim().replace(/[\s().-]/g, "");
  const international = compact.startsWith("+")
    ? compact
    : /^\d{10}$/.test(compact)
      ? `+91${compact}`
      : /^91\d{10}$/.test(compact)
        ? `+${compact}`
        : null;

  return international && /^\+[1-9]\d{7,14}$/.test(international) ? international : null;
}
