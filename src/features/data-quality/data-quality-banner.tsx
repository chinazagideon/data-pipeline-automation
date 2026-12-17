"use client";

import * as React from "react";
import { AlertTriangle, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Drawer } from "@/components/ui/drawer";
import { cn } from "@/lib/utils";
import type { DataQualityWarningView } from "@/types/dashboard";

interface DataQualityBannerProps {
  warnings: DataQualityWarningView[];
}

const DOMAIN_LABELS: Record<string, string> = {
  sales: "Sales",
  project_delivery: "Project Delivery",
  people_ops: "People Ops",
};

function formatDomain(domain: string): string {
  return (
    DOMAIN_LABELS[domain] ??
    domain
      .replace(/_/g, " ")
      .replace(/\b\w/g, (char) => char.toUpperCase())
  );
}

export function DataQualityBanner({ warnings }: DataQualityBannerProps) {
  const [open, setOpen] = React.useState(false);
  const [selectedDomain, setSelectedDomain] = React.useState<string>("all");

  if (warnings.length === 0) {
    return null;
  }

  const countsByDomain = warnings.reduce<Record<string, number>>((acc, w) => {
    acc[w.sourceDomain] = (acc[w.sourceDomain] ?? 0) + 1;
    return acc;
  }, {});

  const domains = Object.keys(countsByDomain);
  const summaryParts = domains.map(
    (domain) => `${countsByDomain[domain]} ${formatDomain(domain)}`,
  );

  const filteredWarnings =
    selectedDomain === "all"
      ? warnings
      : warnings.filter((w) => w.sourceDomain === selectedDomain);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between gap-4 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-left transition-colors hover:bg-[#fef3c7]/70 cursor-pointer"
      >
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#d97706]" />
          <div className="text-[13px] leading-snug text-[#92400e]">
            <span className="font-semibold">
              {warnings.length} data quality{" "}
              {warnings.length === 1 ? "warning" : "warnings"} detected:
            </span>{" "}
            <span>{summaryParts.join(" · ")}</span>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 text-[13px] font-semibold text-[#92400e]">
          Inspect records
          <ChevronRight className="h-4 w-4" />
        </span>
      </button>

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        title="Data quality warnings"
        description={`${warnings.length} affected ${
          warnings.length === 1 ? "record" : "records"
        } or incomplete calculations flagged during this reporting run.`}
      >
        <div className="mb-4 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDomain("all")}
            className={cn(
              "rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer",
              selectedDomain === "all"
                ? "bg-[#111111] text-[#ffffff]"
                : "bg-[#f5f5f5] text-[#374151] hover:bg-[#e5e7eb]",
            )}
          >
            All ({warnings.length})
          </button>
          {domains.map((domain) => (
            <button
              key={domain}
              type="button"
              onClick={() => setSelectedDomain(domain)}
              className={cn(
                "rounded-full px-3 py-1 text-[12px] font-medium cursor-pointer",
                selectedDomain === domain
                  ? "bg-[#111111] text-[#ffffff]"
                  : "bg-[#f5f5f5] text-[#374151] hover:bg-[#e5e7eb]",
              )}
            >
              {formatDomain(domain)} ({countsByDomain[domain]})
            </button>
          ))}
        </div>

        <ul className="space-y-3">
          {filteredWarnings.map((warning) => (
            <li
              key={warning.id}
              className="rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">
                  {formatDomain(warning.sourceDomain)}
                </Badge>
                <Badge variant="warning">
                  {warning.warningType.replace(/_/g, " ")}
                </Badge>
                {warning.sourceRecordId ? (
                  <code className="rounded bg-[#f5f5f5] px-1.5 py-0.5 font-mono text-[12px] text-[#374151]">
                    {warning.sourceRecordId}
                  </code>
                ) : null}
                {warning.fieldName ? (
                  <span className="text-[12px] text-[#6b7280]">
                    field: <code className="font-mono">{warning.fieldName}</code>
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-[14px] leading-relaxed text-[#374151]">
                {warning.message}
              </p>
            </li>
          ))}
        </ul>
      </Drawer>
    </>
  );
}
