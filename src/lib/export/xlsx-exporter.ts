import ExcelJS from "exceljs";
import { formatDateRangeLabel } from "@/lib/dates";
import { neutralizeSpreadsheetFormula } from "@/lib/export/sanitize";
import {
  buildExportFilename,
  type ExportArtifact,
} from "@/lib/export/types";
import type { DashboardSnapshot } from "@/types/dashboard";

const HEADER_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF111111" },
};

const HEADER_FONT: Partial<ExcelJS.Font> = {
  bold: true,
  color: { argb: "FFFFFFFF" },
  size: 10,
};

const SECTION_FILL: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFF3F4F6" },
};

function safeText(value: string | null | undefined): string {
  if (!value) return "";
  return neutralizeSpreadsheetFormula(value);
}

function styleHeaderRow(sheet: ExcelJS.Worksheet): void {
  const row = sheet.getRow(1);
  row.eachCell((cell) => {
    cell.fill = HEADER_FILL;
    cell.font = HEADER_FONT;
    cell.alignment = { vertical: "middle", horizontal: "left" };
  });
  row.height = 24;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
}

function addSummarySheet(
  workbook: ExcelJS.Workbook,
  snapshot: DashboardSnapshot,
): void {
  const sheet = workbook.addWorksheet("Summary");
  sheet.columns = [
    { header: "Domain", key: "domain", width: 18 },
    { header: "Metric", key: "metric", width: 28 },
    { header: "Value", key: "value", width: 18 },
    { header: "Unit", key: "unit", width: 14 },
  ];
  styleHeaderRow(sheet);

  type MetricFormat = "integer" | "amount" | "signed_amount" | "percent" | "days";

  const appendMetric = (
    domain: string,
    metric: string,
    value: number | null,
    unit: string,
    fmt: MetricFormat,
  ) => {
    const row = sheet.addRow({
      domain: safeText(domain),
      metric: safeText(metric),
      value: value ?? null,
      unit: safeText(unit),
    });
    const valueCell = row.getCell("value");
    if (value !== null) {
      switch (fmt) {
        case "integer":
          valueCell.numFmt = "#,##0";
          break;
        case "amount":
          valueCell.numFmt = "#,##0.00";
          break;
        case "signed_amount":
          valueCell.numFmt = "+#,##0.00;-#,##0.00;0.00";
          break;
        case "percent":
          valueCell.numFmt = "0.0%";
          break;
        case "days":
          valueCell.numFmt = '0.0" d"';
          break;
      }
    }
  };

  if (snapshot.sales) {
    const s = snapshot.sales;
    appendMetric("Sales", "Total Leads", s.totalLeads, "count", "integer");
    appendMetric("Sales", "Closed Won Deals", s.closedWonDeals, "count", "integer");
    appendMetric("Sales", "Closed Lost Deals", s.closedLostDeals, "count", "integer");
    appendMetric("Sales", "Pipeline Value", s.pipelineValue, "amount", "amount");
    appendMetric("Sales", "Revenue Won", s.revenueWon, "amount", "amount");
    appendMetric("Sales", "Win Rate", s.winRate, "ratio", "percent");
    appendMetric("Sales", "Marketing Spend", s.marketingSpend, "amount", "amount");
    appendMetric("Sales", "Cost Per Lead", s.costPerLead, "amount", "amount");
  }

  if (snapshot.delivery) {
    const d = snapshot.delivery;
    appendMetric("Delivery", "Active Projects", d.activeProjects, "count", "integer");
    appendMetric("Delivery", "Completed Projects", d.completedProjects, "count", "integer");
    appendMetric("Delivery", "Blocked Projects", d.blockedProjects, "count", "integer");
    appendMetric("Delivery", "On-Time Completion Rate", d.onTimeCompletionRate, "ratio", "percent");
    appendMetric("Delivery", "Average Delay Days", d.averageDelayDays, "days", "days");
    appendMetric("Delivery", "Budget Variance", d.budgetVariance, "amount", "signed_amount");
    appendMetric("Delivery", "Over-Budget Projects", d.overBudgetProjects, "count", "integer");
  }

  if (snapshot.peopleOps) {
    const p = snapshot.peopleOps;
    appendMetric("People Ops", "Applications", p.applications, "count", "integer");
    appendMetric("People Ops", "Offers Accepted", p.offersAccepted, "count", "integer");
    appendMetric("People Ops", "New Hires", p.newHires, "count", "integer");
    appendMetric("People Ops", "Exits", p.exits, "count", "integer");
    appendMetric("People Ops", "Active Headcount", p.activeHeadcount, "count", "integer");
    appendMetric("People Ops", "Time to Hire", p.timeToHireDays, "days", "days");
    appendMetric("People Ops", "Offer Acceptance Time", p.offerAcceptanceTimeDays, "days", "days");
    appendMetric("People Ops", "Attrition Rate", p.attritionRate, "ratio", "percent");
  }
}

function addBreakdownsSheet(
  workbook: ExcelJS.Workbook,
  snapshot: DashboardSnapshot,
): void {
  const sheet = workbook.addWorksheet("Breakdowns");
  sheet.columns = [
    { header: "Domain", key: "domain", width: 16 },
    { header: "Breakdown", key: "breakdown", width: 26 },
    { header: "Segment", key: "segment", width: 26 },
    { header: "Value", key: "value", width: 18 },
  ];
  styleHeaderRow(sheet);

  const appendBreakdown = (
    domain: string,
    breakdown: string,
    items: Array<{ name: string; value: number }>,
    numFmt: string,
  ) => {
    for (const item of items) {
      const row = sheet.addRow({
        domain: safeText(domain),
        breakdown: safeText(breakdown),
        segment: safeText(item.name),
        value: item.value,
      });
      row.getCell("value").numFmt = numFmt;
    }
  };

  if (snapshot.sales) {
    appendBreakdown(
      "Sales",
      "Revenue by Lead Source",
      snapshot.sales.revenueByLeadSource,
      "#,##0.00",
    );
  }
  if (snapshot.delivery) {
    appendBreakdown(
      "Delivery",
      "Project Load by Team",
      snapshot.delivery.loadByTeam,
      "#,##0",
    );
  }
  if (snapshot.peopleOps) {
    appendBreakdown(
      "People Ops",
      "Headcount by Department",
      snapshot.peopleOps.headcountByDepartment,
      "#,##0",
    );
  }
}

function addAiInsightsSheet(
  workbook: ExcelJS.Workbook,
  snapshot: DashboardSnapshot,
): void {
  const sheet = workbook.addWorksheet("AI Insights");
  sheet.columns = [
    { header: "Category", key: "category", width: 22 },
    { header: "Insight", key: "insight", width: 88 },
  ];
  styleHeaderRow(sheet);

  if (!snapshot.aiInsights) {
    sheet.addRow({
      category: "Status",
      insight: "No AI executive insights available for this report run.",
    });
    return;
  }

  const ai = snapshot.aiInsights;
  const summaryRow = sheet.addRow({
    category: "Executive Summary",
    insight: safeText(ai.executiveSummary),
  });
  summaryRow.getCell("category").fill = SECTION_FILL;
  summaryRow.getCell("category").font = { bold: true };
  summaryRow.getCell("insight").alignment = { wrapText: true, vertical: "top" };

  const sections: Array<[string, string[]]> = [
    ["Trend", ai.trends],
    ["Anomaly", ai.anomalies],
    ["Operational Risk", ai.operationalRisks],
    ["Recommended Action", ai.recommendedActions],
  ];

  for (const [label, items] of sections) {
    for (const item of items) {
      const row = sheet.addRow({
        category: label,
        insight: safeText(item),
      });
      row.getCell("insight").alignment = { wrapText: true, vertical: "top" };
    }
  }
}

function addWarningsSheet(
  workbook: ExcelJS.Workbook,
  snapshot: DashboardSnapshot,
): void {
  const sheet = workbook.addWorksheet("Data Warnings");
  sheet.columns = [
    { header: "Domain", key: "domain", width: 18 },
    { header: "Warning Type", key: "warningType", width: 24 },
    { header: "Record ID", key: "recordId", width: 22 },
    { header: "Field", key: "field", width: 20 },
    { header: "Message", key: "message", width: 60 },
    { header: "Created At (UTC)", key: "createdAt", width: 24 },
  ];
  styleHeaderRow(sheet);

  if (snapshot.warnings.length === 0) {
    sheet.addRow({
      domain: "All",
      warningType: "none",
      recordId: "",
      field: "",
      message: "No data quality warnings recorded for this run.",
      createdAt: "",
    });
    return;
  }

  for (const warning of snapshot.warnings) {
    const row = sheet.addRow({
      domain: safeText(warning.sourceDomain),
      warningType: safeText(warning.warningType),
      recordId: safeText(warning.sourceRecordId),
      field: safeText(warning.fieldName),
      message: safeText(warning.message),
      createdAt: safeText(warning.createdAt),
    });
    row.getCell("message").alignment = { wrapText: true, vertical: "top" };
  }
}

function addMetadataSheet(
  workbook: ExcelJS.Workbook,
  snapshot: DashboardSnapshot,
): void {
  const sheet = workbook.addWorksheet("Metadata");
  sheet.columns = [
    { header: "Field", key: "field", width: 26 },
    { header: "Value", key: "value", width: 54 },
  ];
  styleHeaderRow(sheet);

  const periodStart = snapshot.run?.periodStart ?? snapshot.selectedPeriod.periodStart;
  const periodEnd = snapshot.run?.periodEnd ?? snapshot.selectedPeriod.periodEnd;

  const entries: Array<[string, string | number]> = [
    ["Report", "Koya Talent Operations Executive Dashboard"],
    ["Run ID", snapshot.run?.id ?? "N/A"],
    ["Period Key", snapshot.run?.periodKey ?? snapshot.selectedPeriod.dbPeriodKey],
    ["Period Label", snapshot.run?.periodLabel ?? snapshot.selectedPeriod.label],
    ["Reporting Window", formatDateRangeLabel(periodStart, periodEnd)],
    ["Period Start (UTC)", periodStart],
    ["Period End (UTC)", periodEnd],
    ["Reference Date (UTC)", snapshot.run?.referenceDate ?? snapshot.selectedPeriod.referenceDate],
    ["Run Status", snapshot.run?.status ?? "missing"],
    ["Last Synced At (UTC)", snapshot.run?.updatedAt ?? snapshot.run?.executedAt ?? "N/A"],
    [
      "In-Flight Refresh",
      snapshot.activeRun
        ? `Yes (${snapshot.activeRun.id}) — exported from latest completed run`
        : "No",
    ],
    ["Data Quality Warnings", snapshot.warnings.length],
    ["AI Insights Model", snapshot.aiInsights?.modelName ?? "N/A"],
    ["Exported At (UTC)", new Date().toISOString()],
  ];

  for (const [field, value] of entries) {
    sheet.addRow({
      field,
      value: typeof value === "string" ? safeText(value) : value,
    });
  }
}

export async function generateXlsxExport(
  snapshot: DashboardSnapshot,
): Promise<ExportArtifact> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Koya Talent Operations";
  workbook.created = new Date();

  addSummarySheet(workbook, snapshot);
  addBreakdownsSheet(workbook, snapshot);
  addAiInsightsSheet(workbook, snapshot);
  addWarningsSheet(workbook, snapshot);
  addMetadataSheet(workbook, snapshot);

  const rawBuffer = await workbook.xlsx.writeBuffer();
  const buffer = new Uint8Array(rawBuffer);

  return {
    format: "xlsx",
    buffer,
    contentType:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    filename: buildExportFilename(snapshot, "xlsx"),
  };
}
