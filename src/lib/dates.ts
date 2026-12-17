export const PRESET_PERIOD_KEYS = [
  "last_30_days",
  "last_90_days",
  "ytd",
] as const;

export type PresetPeriodKey = (typeof PRESET_PERIOD_KEYS)[number];
export type PeriodKey = PresetPeriodKey | "custom";

export interface ResolvedPeriodWindow {
  periodKey: PeriodKey;
  /** Key stored/queried in Supabase report_runs.period_key */
  dbPeriodKey: string;
  label: string;
  shortLabel: string;
  periodStart: string;
  periodEnd: string;
  referenceDate: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a string is a real YYYY-MM-DD calendar date in UTC.
 */
export function isIsoDateString(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) {
    return false;
  }

  const [yearStr, monthStr, dayStr] = value.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parseUtcDate(isoDate: string): Date {
  if (!isIsoDateString(isoDate)) {
    throw new Error(`Invalid ISO date string: "${isoDate}"`);
  }
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(year!, month! - 1, day!));
}

function toIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function subtractDaysUtc(isoDate: string, days: number): string {
  const date = parseUtcDate(isoDate);
  date.setUTCDate(date.getUTCDate() - days);
  return toIsoDate(date);
}

export function formatShortDate(isoDate: string): string {
  const date = parseUtcDate(isoDate);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatDateRangeLabel(startIso: string, endIso: string): string {
  const start = parseUtcDate(startIso);
  const end = parseUtcDate(endIso);

  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();

  const startFormatted = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
    timeZone: "UTC",
  }).format(start);

  const endFormatted = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(end);

  return `${startFormatted} – ${endFormatted}`;
}

export function resolvePresetWindow(
  preset: PresetPeriodKey,
  referenceDate: string,
): ResolvedPeriodWindow {
  const ref = parseUtcDate(referenceDate);
  const periodEnd = toIsoDate(ref);

  let periodStart: string;
  let shortLabel: string;

  switch (preset) {
    case "last_30_days":
      periodStart = subtractDaysUtc(periodEnd, 30);
      shortLabel = "Last 30 days";
      break;
    case "last_90_days":
      periodStart = subtractDaysUtc(periodEnd, 90);
      shortLabel = "Last 90 days";
      break;
    case "ytd":
      periodStart = `${ref.getUTCFullYear()}-01-01`;
      shortLabel = "Year to date";
      break;
  }

  return {
    periodKey: preset,
    dbPeriodKey: preset,
    shortLabel,
    label: `${shortLabel} (${formatDateRangeLabel(periodStart, periodEnd)})`,
    periodStart,
    periodEnd,
    referenceDate: periodEnd,
  };
}

export function resolveCustomWindow(
  customStart: string,
  customEnd: string,
  referenceDate: string,
): ResolvedPeriodWindow {
  if (!isIsoDateString(customStart)) {
    throw new Error(`Invalid custom_start ISO date: "${customStart}"`);
  }
  if (!isIsoDateString(customEnd)) {
    throw new Error(`Invalid custom_end ISO date: "${customEnd}"`);
  }
  if (customStart > customEnd) {
    throw new Error(
      `custom_start (${customStart}) must be on or before custom_end (${customEnd})`,
    );
  }

  return {
    periodKey: "custom",
    dbPeriodKey: `custom_${customStart}_${customEnd}`,
    shortLabel: "Custom range",
    label: `Custom (${formatDateRangeLabel(customStart, customEnd)})`,
    periodStart: customStart,
    periodEnd: customEnd,
    referenceDate,
  };
}

export function isPresetPeriodKey(value: string): value is PresetPeriodKey {
  return (PRESET_PERIOD_KEYS as readonly string[]).includes(value);
}

export function parseDashboardPeriodParams(
  params: {
    period?: string | string[];
    start?: string | string[];
    end?: string | string[];
  },
  referenceDate: string,
): ResolvedPeriodWindow {
  const periodRaw = Array.isArray(params.period)
    ? params.period[0]
    : params.period;
  const startRaw = Array.isArray(params.start) ? params.start[0] : params.start;
  const endRaw = Array.isArray(params.end) ? params.end[0] : params.end;

  if (
    periodRaw === "custom" &&
    startRaw &&
    endRaw &&
    isIsoDateString(startRaw) &&
    isIsoDateString(endRaw) &&
    startRaw <= endRaw
  ) {
    return resolveCustomWindow(startRaw, endRaw, referenceDate);
  }

  if (periodRaw && isPresetPeriodKey(periodRaw)) {
    return resolvePresetWindow(periodRaw, referenceDate);
  }

  return resolvePresetWindow("last_30_days", referenceDate);
}
