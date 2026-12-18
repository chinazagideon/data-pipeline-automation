"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarRange,
  Info,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  isIsoDateString,
  type PeriodKey,
  type PresetPeriodKey,
  type ResolvedPeriodWindow,
} from "@/lib/dates";

interface PeriodSelectorProps {
  selectedPeriod: ResolvedPeriodWindow;
  hasExistingRun: boolean;
  activeRunId: string | null;
}

type SyncState =
  | { phase: "idle" }
  | { phase: "triggering" }
  | { phase: "streaming"; runId: string; status: string }
  | { phase: "blocked"; message: string }
  | { phase: "error"; message: string };

const PRESET_TABS: { key: PresetPeriodKey; label: string }[] = [
  { key: "last_30_days", label: "Last 30 days" },
  { key: "last_90_days", label: "Last 90 days" },
  { key: "ytd", label: "Year to date" },
];

export function PeriodSelector({
  selectedPeriod,
  hasExistingRun,
  activeRunId,
}: PeriodSelectorProps) {
  const router = useRouter();
  const [showCustom, setShowCustom] = React.useState(
    selectedPeriod.periodKey === "custom",
  );
  const [customStart, setCustomStart] = React.useState(
    selectedPeriod.periodStart,
  );
  const [customEnd, setCustomEnd] = React.useState(selectedPeriod.periodEnd);
  const [customError, setCustomError] = React.useState<string | null>(null);
  const [syncState, setSyncState] = React.useState<SyncState>({
    phase: "idle",
  });

  const eventSourceRef = React.useRef<EventSource | null>(null);
  const autoTriggeredKeyRef = React.useRef<string | null>(null);

  const closeStream = React.useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    setCustomStart(selectedPeriod.periodStart);
    setCustomEnd(selectedPeriod.periodEnd);
    setShowCustom(selectedPeriod.periodKey === "custom");
  }, [
    selectedPeriod.periodKey,
    selectedPeriod.periodStart,
    selectedPeriod.periodEnd,
  ]);

  React.useEffect(() => {
    return () => {
      closeStream();
    };
  }, [closeStream]);

  const subscribeToRun = React.useCallback(
    (runId: string) => {
      closeStream();
      setSyncState({ phase: "streaming", runId, status: "running" });

      const es = new EventSource(
        `/api/report-events?runId=${encodeURIComponent(runId)}`,
      );
      eventSourceRef.current = es;

      es.addEventListener("status", (event) => {
        try {
          const data = JSON.parse((event as MessageEvent).data) as {
            status?: string;
          };
          setSyncState({
            phase: "streaming",
            runId,
            status: data.status ?? "running",
          });
        } catch {
          // ignore malformed status frame
        }
      });

      es.addEventListener("completed", () => {
        closeStream();
        setSyncState({ phase: "idle" });
        router.refresh();
      });

      es.addEventListener("failed", (event) => {
        closeStream();
        let message = "Report workflow failed. Check n8n execution logs.";
        try {
          const data = JSON.parse((event as MessageEvent).data) as {
            message?: string;
          };
          if (data.message) message = data.message;
        } catch {
          // use default message
        }
        setSyncState({ phase: "error", message });
      });

      es.addEventListener("timeout", () => {
        closeStream();
        setSyncState({
          phase: "error",
          message:
            "Report generation timed out waiting for completion. Try refreshing shortly.",
        });
      });

      es.onerror = () => {
        closeStream();
        setSyncState({
          phase: "error",
          message: "Lost connection to live report updates.",
        });
      };
    },
    [closeStream, router],
  );

  const triggerAndStream = React.useCallback(
    async (
      periodKey: PeriodKey,
      range?: { customStart: string; customEnd: string },
    ) => {
      closeStream();
      setSyncState({ phase: "triggering" });

      try {
        const res = await fetch("/api/trigger-report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            periodKey === "custom" && range
              ? {
                  period_key: "custom",
                  custom_start: range.customStart,
                  custom_end: range.customEnd,
                }
              : { period_key: periodKey },
          ),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          runId?: string | null;
          status?: "running" | "blocked";
          periodLabel?: string | null;
          error?: string;
        };

        if (res.ok && payload.status === "blocked") {
          const label = payload.periodLabel || "the selected date range";
          setSyncState({
            phase: "blocked",
            message: `No matching data found for ${label}. Try a different date range.`,
          });
          return;
        }

        if (!res.ok || !payload.runId) {
          setSyncState({
            phase: "error",
            message:
              payload.error ??
              "Could not trigger workflow. Verify N8N_WEBHOOK_URL in .env.local.",
          });
          return;
        }

        subscribeToRun(payload.runId);
      } catch (err) {
        setSyncState({
          phase: "error",
          message:
            err instanceof Error
              ? err.message
              : "Network error triggering workflow",
        });
      }
    },
    [closeStream, subscribeToRun],
  );

  // Attach to an already in-flight run, or auto-trigger missing period once per dbPeriodKey
  React.useEffect(() => {
    if (activeRunId) {
      autoTriggeredKeyRef.current = selectedPeriod.dbPeriodKey;
      subscribeToRun(activeRunId);
      return;
    }

    if (
      !hasExistingRun &&
      autoTriggeredKeyRef.current !== selectedPeriod.dbPeriodKey
    ) {
      autoTriggeredKeyRef.current = selectedPeriod.dbPeriodKey;
      void triggerAndStream(
        selectedPeriod.periodKey,
        selectedPeriod.periodKey === "custom"
          ? {
              customStart: selectedPeriod.periodStart,
              customEnd: selectedPeriod.periodEnd,
            }
          : undefined,
      );
    }
  }, [activeRunId, hasExistingRun, selectedPeriod, subscribeToRun, triggerAndStream]);

  const handleSelectPreset = (key: PresetPeriodKey) => {
    setShowCustom(false);
    setCustomError(null);
    if (syncState.phase === "blocked" || syncState.phase === "error") {
      setSyncState({ phase: "idle" });
    }
    router.push(`/?period=${key}`);
  };

  const handleApplyCustom = (event: React.FormEvent) => {
    event.preventDefault();
    if (!isIsoDateString(customStart) || !isIsoDateString(customEnd)) {
      setCustomError("Enter valid YYYY-MM-DD dates.");
      return;
    }
    if (customStart > customEnd) {
      setCustomError("Start date must be on or before end date.");
      return;
    }
    setCustomError(null);
    if (syncState.phase === "blocked" || syncState.phase === "error") {
      setSyncState({ phase: "idle" });
    }
    const params = new URLSearchParams({
      period: "custom",
      start: customStart,
      end: customEnd,
    });
    router.push(`/?${params.toString()}`);
  };

  const handleManualRefresh = () => {
    void triggerAndStream(
      selectedPeriod.periodKey,
      selectedPeriod.periodKey === "custom"
        ? {
            customStart: selectedPeriod.periodStart,
            customEnd: selectedPeriod.periodEnd,
          }
        : undefined,
    );
  };

  const isBusy =
    syncState.phase === "triggering" || syncState.phase === "streaming";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Cal.com signature nav-pill-group */}
        <div
          role="tablist"
          aria-label="Reporting period"
          className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#f8f9fa] p-1.5 border border-[#e5e7eb]"
        >
          {PRESET_TABS.map((tab) => {
            const active =
              !showCustom && selectedPeriod.periodKey === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectPreset(tab.key)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all cursor-pointer",
                  active
                    ? "bg-[#ffffff] text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                    : "text-[#6b7280] hover:text-[#111111]",
                )}
              >
                {tab.label}
              </button>
            );
          })}
          <button
            type="button"
            role="tab"
            aria-selected={showCustom}
            onClick={() => setShowCustom((prev) => !prev)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition-all cursor-pointer",
              showCustom
                ? "bg-[#ffffff] text-[#111111] shadow-[0_1px_2px_rgba(0,0,0,0.06)]"
                : "text-[#6b7280] hover:text-[#111111]",
            )}
          >
            <CalendarRange className="h-3.5 w-3.5" />
            <span>Custom</span>
          </button>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={handleManualRefresh}
          disabled={isBusy}
        >
          {isBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          <span>{isBusy ? "Running workflow…" : "Refresh data"}</span>
        </Button>
      </div>

      {showCustom ? (
        <form
          onSubmit={handleApplyCustom}
          className="flex flex-wrap items-end gap-3 rounded-xl border border-[#e5e7eb] bg-[#f8f9fa] p-4"
        >
          <div className="flex flex-col gap-1">
            <label
              htmlFor="custom-start"
              className="text-[12px] font-medium text-[#6b7280]"
            >
              Start date
            </label>
            <input
              id="custom-start"
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-10 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-[14px] text-[#111111] focus:border-[#111111] focus:outline-none"
              required
            />
          </div>
          <div className="flex flex-col gap-1">
            <label
              htmlFor="custom-end"
              className="text-[12px] font-medium text-[#6b7280]"
            >
              End date
            </label>
            <input
              id="custom-end"
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-10 rounded-lg border border-[#e5e7eb] bg-[#ffffff] px-3 text-[14px] text-[#111111] focus:border-[#111111] focus:outline-none"
              required
            />
          </div>
          <Button type="submit" disabled={isBusy}>
            Apply range
          </Button>
          {customError ? (
            <p className="w-full text-[13px] text-[#ef4444]">{customError}</p>
          ) : null}
        </form>
      ) : null}

      {isBusy ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-[#e5e7eb] bg-[#f8f9fa] px-4 py-3 text-[13px] text-[#374151]"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[#111111]" />
          <span>
            {syncState.phase === "triggering"
              ? `Triggering workflow for ${selectedPeriod.label}…`
              : `Workflow (${syncState.status}) — Dashboard will be updated shortly.`}
          </span>
        </div>
      ) : null}

      {syncState.phase === "blocked" ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#fde68a] bg-[#fffbeb] px-4 py-3 text-[13px] text-[#92400e]"
        >
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0" />
            <span>{syncState.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setSyncState({ phase: "idle" })}
            className="text-[12px] font-medium underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {syncState.phase === "error" ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#fecaca] bg-[#fef2f2] px-4 py-3 text-[13px] text-[#991b1b]"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{syncState.message}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleManualRefresh}
            >
              Retry
            </Button>
            <button
              type="button"
              onClick={() => setSyncState({ phase: "idle" })}
              className="text-[12px] font-medium underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
