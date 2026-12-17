import { formatDateRangeLabel } from "@/lib/dates";
import { escapeCsvCell } from "@/lib/export/sanitize";
import {
  buildExportFilename,
  type ExportArtifact,
} from "@/lib/export/types";
import type { DashboardSnapshot } from "@/types/dashboard";

const UTF8_BOM = "\uFEFF";

interface CsvRow {
  section: string;
  category: string;
  metric: string;
  value: string | number | null;
  notes: string;
}

function formatRatioPercentRaw(ratio: number | null): string {
  if (ratio === null || Number.isNaN(ratio)) {
    return "";
  }
  return `${(ratio * 100).toFixed(1)}%`;
}

export async function generateCsvExport(
  snapshot: DashboardSnapshot,
): Promise<ExportArtifact> {
  const rows: CsvRow[] = [];
  const periodStart = snapshot.run?.periodStart ?? snapshot.selectedPeriod.periodStart;
  const periodEnd = snapshot.run?.periodEnd ?? snapshot.selectedPeriod.periodEnd;
  const rangeLabel = formatDateRangeLabel(periodStart, periodEnd);

  // Metadata
  rows.push(
    {
      section: "Metadata",
      category: "Report Run",
      metric: "Run ID",
      value: snapshot.run?.id ?? "",
      notes: "",
    },
    {
      section: "Metadata",
      category: "Report Run",
      metric: "Period",
      value: snapshot.run?.periodLabel ?? snapshot.selectedPeriod.label,
      notes: rangeLabel,
    },
    {
      section: "Metadata",
      category: "Report Run",
      metric: "Period Start",
      value: periodStart,
      notes: "ISO date (UTC)",
    },
    {
      section: "Metadata",
      category: "Report Run",
      metric: "Period End",
      value: periodEnd,
      notes: "ISO date (UTC)",
    },
    {
      section: "Metadata",
      category: "Report Run",
      metric: "Reference Date",
      value: snapshot.run?.referenceDate ?? snapshot.selectedPeriod.referenceDate,
      notes: "ISO date (UTC)",
    },
    {
      section: "Metadata",
      category: "Report Run",
      metric: "Run Status",
      value: snapshot.run?.status ?? "missing",
      notes: snapshot.activeRun
        ? `Refresh in progress (active run ${snapshot.activeRun.id})`
        : "",
    },
    {
      section: "Metadata",
      category: "Report Run",
      metric: "Last Synced At",
      value: snapshot.run?.updatedAt ?? snapshot.run?.executedAt ?? "",
      notes: "UTC timestamp",
    },
  );

  // Sales KPIs & Breakdown
  if (snapshot.sales) {
    const s = snapshot.sales;
    rows.push(
      { section: "Sales", category: "KPI", metric: "Total Leads", value: s.totalLeads, notes: "count" },
      { section: "Sales", category: "KPI", metric: "Closed Won Deals", value: s.closedWonDeals, notes: "count" },
      { section: "Sales", category: "KPI", metric: "Closed Lost Deals", value: s.closedLostDeals, notes: "count" },
      { section: "Sales", category: "KPI", metric: "Pipeline Value", value: s.pipelineValue, notes: "amount" },
      { section: "Sales", category: "KPI", metric: "Revenue Won", value: s.revenueWon, notes: "amount" },
      { section: "Sales", category: "KPI", metric: "Win Rate", value: formatRatioPercentRaw(s.winRate), notes: "percentage" },
      { section: "Sales", category: "KPI", metric: "Marketing Spend", value: s.marketingSpend, notes: "amount" },
      { section: "Sales", category: "KPI", metric: "Cost Per Lead", value: s.costPerLead, notes: "amount" },
    );
    for (const item of s.revenueByLeadSource) {
      rows.push({
        section: "Sales",
        category: "Revenue by Lead Source",
        metric: item.name,
        value: item.value,
        notes: "amount",
      });
    }
  }

  // Delivery KPIs & Breakdown
  if (snapshot.delivery) {
    const d = snapshot.delivery;
    rows.push(
      { section: "Delivery", category: "KPI", metric: "Active Projects", value: d.activeProjects, notes: "count" },
      { section: "Delivery", category: "KPI", metric: "Completed Projects", value: d.completedProjects, notes: "count" },
      { section: "Delivery", category: "KPI", metric: "Blocked Projects", value: d.blockedProjects, notes: "count" },
      { section: "Delivery", category: "KPI", metric: "On-Time Completion Rate", value: formatRatioPercentRaw(d.onTimeCompletionRate), notes: "percentage" },
      { section: "Delivery", category: "KPI", metric: "Average Delay Days", value: d.averageDelayDays, notes: "days" },
      { section: "Delivery", category: "KPI", metric: "Budget Variance", value: d.budgetVariance, notes: "signed amount" },
      { section: "Delivery", category: "KPI", metric: "Over-Budget Projects", value: d.overBudgetProjects, notes: "count" },
    );
    for (const item of d.loadByTeam) {
      rows.push({
        section: "Delivery",
        category: "Project Load by Team",
        metric: item.name,
        value: item.value,
        notes: "projects",
      });
    }
  }

  // People Ops KPIs & Breakdown
  if (snapshot.peopleOps) {
    const p = snapshot.peopleOps;
    rows.push(
      { section: "People Ops", category: "KPI", metric: "Applications", value: p.applications, notes: "count" },
      { section: "People Ops", category: "KPI", metric: "Offers Accepted", value: p.offersAccepted, notes: "count" },
      { section: "People Ops", category: "KPI", metric: "New Hires", value: p.newHires, notes: "count" },
      { section: "People Ops", category: "KPI", metric: "Exits", value: p.exits, notes: "count" },
      { section: "People Ops", category: "KPI", metric: "Active Headcount", value: p.activeHeadcount, notes: "count" },
      { section: "People Ops", category: "KPI", metric: "Time to Hire", value: p.timeToHireDays, notes: "days" },
      { section: "People Ops", category: "KPI", metric: "Offer Acceptance Time", value: p.offerAcceptanceTimeDays, notes: "days" },
      { section: "People Ops", category: "KPI", metric: "Attrition Rate", value: formatRatioPercentRaw(p.attritionRate), notes: "percentage" },
    );
    for (const item of p.headcountByDepartment) {
      rows.push({
        section: "People Ops",
        category: "Headcount by Department",
        metric: item.name,
        value: item.value,
        notes: "people",
      });
    }
  }

  // AI Insights
  if (snapshot.aiInsights) {
    const ai = snapshot.aiInsights;
    rows.push({
      section: "AI Insights",
      category: "Executive Summary",
      metric: "Summary",
      value: ai.executiveSummary,
      notes: ai.modelName ?? "",
    });
    const groups: Array<[string, string[]]> = [
      ["Trend", ai.trends],
      ["Anomaly", ai.anomalies],
      ["Operational Risk", ai.operationalRisks],
      ["Recommended Action", ai.recommendedActions],
    ];
    for (const [category, items] of groups) {
      items.forEach((item, index) => {
        rows.push({
          section: "AI Insights",
          category,
          metric: `${category} #${index + 1}`,
          value: item,
          notes: "",
        });
      });
    }
  }

  // Data Quality Warnings
  for (const warning of snapshot.warnings) {
    rows.push({
      section: "Data Quality Warnings",
      category: warning.sourceDomain,
      metric: warning.warningType,
      value: warning.message,
      notes: [
        warning.sourceRecordId ? `record=${warning.sourceRecordId}` : null,
        warning.fieldName ? `field=${warning.fieldName}` : null,
      ]
        .filter(Boolean)
        .join("; "),
    });
  }

  const headerLine = ["section", "category", "metric", "value", "notes"].join(",");
  const dataLines = rows.map((row) =>
    [
      escapeCsvCell(row.section),
      escapeCsvCell(row.category),
      escapeCsvCell(row.metric),
      escapeCsvCell(row.value),
      escapeCsvCell(row.notes),
    ].join(","),
  );

  const csvText = `${UTF8_BOM}${[headerLine, ...dataLines].join("\r\n")}\r\n`;
  const buffer = new TextEncoder().encode(csvText);

  return {
    format: "csv",
    buffer,
    contentType: "text/csv; charset=utf-8",
    filename: buildExportFilename(snapshot, "csv"),
  };
}
