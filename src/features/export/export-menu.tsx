"use client";

import * as React from "react";
import {
  ChevronDown,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Table2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatSyncTimestamp } from "@/lib/format";
import type { ExportFormat } from "@/lib/export/types";

interface ExportMenuProps {
  runId: string | null;
  hasMetrics: boolean;
  isRefreshing: boolean;
  lastSyncedAt: string | null;
  periodLabel: string;
}

interface ExportOption {
  format: ExportFormat;
  label: string;
  extension: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}

const EXPORT_OPTIONS: readonly ExportOption[] = [
  {
    format: "pdf",
    label: "Executive PDF",
    extension: ".pdf",
    description: "Formatted report with KPIs, charts & AI insights",
    icon: FileText,
  },
  {
    format: "xlsx",
    label: "Excel Workbook",
    extension: ".xlsx",
    description: "Multi-sheet KPIs, breakdowns, insights & warnings",
    icon: FileSpreadsheet,
  },
  {
    format: "csv",
    label: "Summary CSV",
    extension: ".csv",
    description: "Flat table for spreadsheet or BI imports",
    icon: Table2,
  },
];

function extractFilenameFromHeader(
  contentDisposition: string | null,
  fallback: string,
): string {
  if (!contentDisposition) return fallback;
  const match = /filename="([^"]+)"/i.exec(contentDisposition);
  return match?.[1] ?? fallback;
}

export function ExportMenu({
  runId,
  hasMetrics,
  isRefreshing,
  lastSyncedAt,
  periodLabel,
}: ExportMenuProps) {
  const [open, setOpen] = React.useState(false);
  const [loadingFormat, setLoadingFormat] = React.useState<ExportFormat | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const isDisabled = !runId || !hasMetrics;

  React.useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleDownload = async (format: ExportFormat) => {
    if (!runId || loadingFormat) return;

    setLoadingFormat(format);
    setErrorMessage(null);

    try {
      const params = new URLSearchParams({
        format,
        runId,
      });
      const response = await fetch(`/api/export?${params.toString()}`, {
        method: "GET",
      });

      if (!response.ok) {
        let serverError = `Export failed (${response.status})`;
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload.error) {
            serverError = payload.error;
          }
        } catch {
          // Non-JSON error body
        }
        throw new Error(serverError);
      }

      const blob = await response.blob();
      const filename = extractFilenameFromHeader(
        response.headers.get("Content-Disposition"),
        `koyadash-export.${format}`,
      );

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);

      setOpen(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to download export",
      );
    } finally {
      setLoadingFormat(null);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={isDisabled}
        aria-haspopup="menu"
        aria-expanded={open}
        title={
          isDisabled
            ? "No completed report snapshot available to export"
            : `Export ${periodLabel}`
        }
        onClick={() => {
          setErrorMessage(null);
          setOpen((prev) => !prev);
        }}
      >
        {loadingFormat ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>Export</span>
        <ChevronDown className="h-3.5 w-3.5 text-[#6b7280]" aria-hidden="true" />
      </Button>

      {open ? (
        <div
          role="menu"
          aria-label="Export dashboard data"
          className="absolute right-0 z-40 mt-2 w-72 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-1.5 shadow-lg"
        >
          <div className="border-b border-[#f3f4f6] px-2.5 py-2">
            <p className="text-[12px] font-semibold text-[#111111]">
              Export snapshot
            </p>
            <p className="text-[11.5px] text-[#6b7280]">
              {periodLabel}
            </p>
            {isRefreshing ? (
              <p className="mt-1 rounded-md bg-[#f8f9fa] px-2 py-1 text-[11px] text-[#374151]">
                Refresh in progress — exporting latest completed snapshot (
                {formatSyncTimestamp(lastSyncedAt)}).
              </p>
            ) : null}
          </div>

          <div className="py-1">
            {EXPORT_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isBusy = loadingFormat === option.format;

              return (
                <button
                  key={option.format}
                  type="button"
                  role="menuitem"
                  disabled={loadingFormat !== null}
                  onClick={() => void handleDownload(option.format)}
                  className="flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-[#f8f9fa] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#e5e7eb] bg-[#ffffff] text-[#111111]">
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Icon className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2 text-[13px] font-medium text-[#111111]">
                      <span>{option.label}</span>
                      <span className="font-mono text-[11px] text-[#6b7280]">
                        {option.extension}
                      </span>
                    </span>
                    <span className="block text-[11.5px] leading-snug text-[#6b7280]">
                      {option.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="mx-1.5 mb-1 rounded-md border border-[#fecaca] bg-[#fef2f2] px-2.5 py-1.5 text-[11.5px] text-[#991b1b]"
            >
              {errorMessage}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
