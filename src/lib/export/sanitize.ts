const FORMULA_PREFIX_RE = /^[\s]*[=+\-@\t\r]/;

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel DDE & formula cells)
 * by prefixing potentially executable string values with a leading apostrophe.
 */
export function neutralizeSpreadsheetFormula(value: string): string {
  if (value.length === 0) {
    return value;
  }
  if (FORMULA_PREFIX_RE.test(value)) {
    return `'${value}`;
  }
  return value;
}

/**
 * Escapes a single cell for RFC 4180 CSV output with formula-injection protection.
 */
export function escapeCsvCell(
  value: string | number | boolean | null | undefined,
): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "";
  }
  if (typeof value === "boolean") {
    return value ? "true" : "false";
  }

  const safe = neutralizeSpreadsheetFormula(value);
  if (
    safe.includes(",") ||
    safe.includes('"') ||
    safe.includes("\n") ||
    safe.includes("\r")
  ) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
