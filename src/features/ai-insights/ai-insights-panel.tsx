import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatSyncTimestamp } from "@/lib/format";
import type { AiInsightsView } from "@/types/dashboard";

interface AiInsightsPanelProps {
  insights: AiInsightsView | null;
}

export function AiInsightsPanel({ insights }: AiInsightsPanelProps) {
  if (!insights) {
    return (
      <section aria-labelledby="ai-insights-heading">
        <Card className="bg-[#f5f5f5] border-[#e5e7eb]">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#111111]" />
              <CardTitle id="ai-insights-heading">
                AI Operational Insights
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-[14px] text-[#6b7280]">
              AI analysis has not been generated for this reporting window yet.
            </p>
          </CardContent>
        </Card>
      </section>
    );
  }

  const combinedFlags = [
    ...insights.operationalRisks.map((text) => ({
      kind: "Risk" as const,
      text,
    })),
    ...insights.anomalies.map((text) => ({
      kind: "Anomaly" as const,
      text,
    })),
  ];

  return (
    <section
      aria-labelledby="ai-insights-heading"
      className="rounded-xl bg-[#f5f5f5] p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#111111]" />
          <h2
            id="ai-insights-heading"
            className="font-display text-[20px] text-[#111111]"
          >
            AI Operational Insights
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {insights.modelName ? (
            <Badge variant="outline" className="font-mono text-[11px]">
              {insights.modelName}
            </Badge>
          ) : null}
          <span className="text-[12px] text-[#6b7280]">
            Generated {formatSyncTimestamp(insights.generatedAt)}
          </span>
        </div>
      </div>

      {/* Executive Summary */}
      <div className="mt-4 rounded-xl border border-[#e5e7eb] bg-[#ffffff] p-5">
        <p className="text-[12px] font-semibold uppercase tracking-[0.04em] text-[#6b7280]">
          Executive Summary
        </p>
        <p className="mt-2 text-[15px] leading-[1.6] text-[#111111]">
          {insights.executiveSummary}
        </p>
        {insights.trends.length > 0 ? (
          <div className="mt-4 border-t border-[#f3f4f6] pt-3">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#6b7280]">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Trends</span>
            </div>
            <ul className="mt-1.5 space-y-1 text-[13px] text-[#374151]">
              {insights.trends.map((trend, idx) => (
                <li key={idx} className="leading-relaxed">
                  • {trend}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Risks/Anomalies + Recommended Actions */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-[#f59e0b]" />
                <CardTitle>Operational Risks &amp; Anomalies</CardTitle>
              </div>
              <Badge
                variant={combinedFlags.length > 0 ? "warning" : "success"}
              >
                {combinedFlags.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {combinedFlags.length === 0 ? (
              <div className="flex items-center gap-2 rounded-lg bg-[#ecfdf5] px-3.5 py-3 text-[13px] text-[#065f46]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>No meaningful issues detected for this period.</span>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {combinedFlags.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-[13.5px] leading-relaxed text-[#374151]"
                  >
                    <span
                      className={
                        item.kind === "Risk"
                          ? "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ef4444]"
                          : "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#f59e0b]"
                      }
                      aria-hidden="true"
                    />
                    <span>
                      <span className="font-semibold text-[#111111]">
                        {item.kind}:{" "}
                      </span>
                      {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#111111]" />
                <CardTitle>Recommended Actions</CardTitle>
              </div>
              <Badge variant="default">
                {insights.recommendedActions.length}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            {insights.recommendedActions.length === 0 ? (
              <p className="text-[13px] text-[#6b7280]">
                No immediate actions recommended.
              </p>
            ) : (
              <ol className="space-y-2.5">
                {insights.recommendedActions.map((action, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 text-[13.5px] leading-relaxed text-[#374151]"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[11px] font-semibold text-[#ffffff]">
                      {idx + 1}
                    </span>
                    <span>{action}</span>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
