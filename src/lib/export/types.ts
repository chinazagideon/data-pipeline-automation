import type { DashboardSnapshot } from "@/types/dashboard";

export const EXPORT_FORMATS = ["pdf", "xlsx", "csv"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];

export interface ExportArtifact {
  format: ExportFormat;
  buffer: Uint8Array;
  contentType: string;
  filename: string;
}

export type ExportFormatter = (
  snapshot: DashboardSnapshot,
) => Promise<ExportArtifact>;

function sanitizeFilenameSegment(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Builds a deterministic, filesystem-safe filename for a dashboard snapshot export.
 */
export function buildExportFilename(
  snapshot: DashboardSnapshot,
  extension: ExportFormat,
): string {
  const periodKey = sanitizeFilenameSegment(
    snapshot.run?.periodKey ?? snapshot.selectedPeriod.dbPeriodKey,
  );
  const start = sanitizeFilenameSegment(
    snapshot.run?.periodStart ?? snapshot.selectedPeriod.periodStart,
  );
  const end = sanitizeFilenameSegment(
    snapshot.run?.periodEnd ?? snapshot.selectedPeriod.periodEnd,
  );

  const periodPart =
    periodKey && !periodKey.startsWith("custom_")
      ? `${periodKey}-${end}`
      : `custom-${start}-to-${end}`;

  return `koyadash-${periodPart}.${extension}`;
}
