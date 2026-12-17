import { generateCsvExport } from "@/lib/export/csv-exporter";
import { generatePdfExport } from "@/lib/export/pdf-exporter";
import {
  EXPORT_FORMATS,
  type ExportArtifact,
  type ExportFormat,
  type ExportFormatter,
} from "@/lib/export/types";
import { generateXlsxExport } from "@/lib/export/xlsx-exporter";
import type { DashboardSnapshot } from "@/types/dashboard";

const EXPORT_FORMATTERS: Record<ExportFormat, ExportFormatter> = {
  pdf: generatePdfExport,
  xlsx: generateXlsxExport,
  csv: generateCsvExport,
};

export { EXPORT_FORMATS, type ExportArtifact, type ExportFormat };

export async function generateDashboardExport(
  snapshot: DashboardSnapshot,
  format: ExportFormat,
): Promise<ExportArtifact> {
  const formatter = EXPORT_FORMATTERS[format];
  return formatter(snapshot);
}
