import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { generateDashboardExport } from "@/lib/export";
import { escapeCsvCell, neutralizeSpreadsheetFormula } from "@/lib/export/sanitize";
import { buildExportFilename } from "@/lib/export/types";
import type { DashboardSnapshot } from "@/types/dashboard";

function createSampleSnapshot(
  overrides: Partial<DashboardSnapshot> = {},
): DashboardSnapshot {
  return {
    selectedPeriod: {
      periodKey: "last_30_days",
      dbPeriodKey: "last_30_days",
      shortLabel: "Last 30 days",
      label: "Last 30 days (31 May – 30 Jun 2026)",
      periodStart: "2026-05-31",
      periodEnd: "2026-06-30",
      referenceDate: "2026-06-30",
    },
    run: {
      id: "11111111-2222-3333-4444-555555555555",
      periodKey: "last_30_days",
      periodLabel: "Last 30 days",
      periodStart: "2026-05-31",
      periodEnd: "2026-06-30",
      referenceDate: "2026-06-30",
      status: "completed",
      executedAt: "2026-06-30T08:00:00Z",
      updatedAt: "2026-06-30T08:01:30Z",
    },
    activeRun: null,
    sales: {
      totalLeads: 140,
      closedWonDeals: 24,
      closedLostDeals: 16,
      pipelineValue: 245000,
      revenueWon: 128500,
      winRate: 0.6,
      marketingSpend: 18200,
      costPerLead: 130,
      revenueByLeadSource: [
        { name: "Partner", value: 58000 },
        { name: "Inbound", value: 45500 },
        { name: "Outbound", value: 25000 },
      ],
    },
    delivery: {
      activeProjects: 18,
      completedProjects: 12,
      blockedProjects: 2,
      onTimeCompletionRate: 0.833,
      averageDelayDays: 2.4,
      budgetVariance: -4200,
      overBudgetProjects: 1,
      loadByTeam: [
        { name: "Platform", value: 8 },
        { name: "Growth", value: 6 },
        { name: "Data", value: 4 },
      ],
    },
    peopleOps: {
      applications: 310,
      offersAccepted: 7,
      newHires: 6,
      exits: 2,
      activeHeadcount: 92,
      timeToHireDays: 28.5,
      offerAcceptanceTimeDays: 4.2,
      attritionRate: 0.022,
      headcountByDepartment: [
        { name: "Engineering", value: 48 },
        { name: "Sales", value: 22 },
        { name: "Operations", value: 22 },
      ],
    },
    aiInsights: {
      executiveSummary:
        "Revenue grew steadily while delivery maintained an 83.3% on-time rate.",
      trends: ["Partner channel leads revenue share at 45%."],
      anomalies: ["=HYPERLINK(\"http://malicious.example\",\"Click\") spike"],
      operationalRisks: ["2 blocked projects require executive escalation."],
      recommendedActions: ["Rebalance Platform team sprint capacity."],
      modelName: "gpt-4.1",
      generatedAt: "2026-06-30T08:01:20Z",
    },
    warnings: [
      {
        id: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
        sourceDomain: "sales",
        warningType: "missing_field",
        sourceRecordId: "REC-42",
        fieldName: "lead_source",
        message: "Lead source was blank; defaulted to Unknown",
        createdAt: "2026-06-30T08:00:15Z",
      },
    ],
    ...overrides,
  };
}

describe("export sanitization", () => {
  it("neutralizes spreadsheet formula prefixes", () => {
    expect(neutralizeSpreadsheetFormula("=SUM(A1:A5)")).toBe("'=SUM(A1:A5)");
    expect(neutralizeSpreadsheetFormula("+1234")).toBe("'+1234");
    expect(neutralizeSpreadsheetFormula("-2+3")).toBe("'-2+3");
    expect(neutralizeSpreadsheetFormula("@IMPORT")).toBe("'@IMPORT");
    expect(neutralizeSpreadsheetFormula("  =cmd")).toBe("'  =cmd");
    expect(neutralizeSpreadsheetFormula("Safe text")).toBe("Safe text");
  });

  it("escapes CSV cells per RFC 4180", () => {
    expect(escapeCsvCell('Hello, "world"')).toBe('"Hello, ""world"""');
    expect(escapeCsvCell("=1+1")).toBe("'=1+1");
    expect(escapeCsvCell(42.5)).toBe("42.5");
    expect(escapeCsvCell(null)).toBe("");
  });
});

describe("buildExportFilename", () => {
  it("formats preset and custom period filenames deterministically", () => {
    const presetSnapshot = createSampleSnapshot();
    expect(buildExportFilename(presetSnapshot, "pdf")).toBe(
      "koyadash-last_30_days-2026-06-30.pdf",
    );

    const customSnapshot = createSampleSnapshot({
      run: {
        ...presetSnapshot.run!,
        periodKey: "custom_2026-01-01_2026-03-31",
        periodStart: "2026-01-01",
        periodEnd: "2026-03-31",
      },
    });
    expect(buildExportFilename(customSnapshot, "xlsx")).toBe(
      "koyadash-custom-2026-01-01-to-2026-03-31.xlsx",
    );
  });
});

describe("generateDashboardExport", () => {
  it("generates a valid UTF-8 CSV with neutralized formula cells", async () => {
    const snapshot = createSampleSnapshot();
    const artifact = await generateDashboardExport(snapshot, "csv");

    expect(artifact.contentType).toBe("text/csv; charset=utf-8");
    expect(artifact.filename).toBe("koyadash-last_30_days-2026-06-30.csv");

    const text = new TextDecoder("utf-8", { ignoreBOM: true }).decode(
      artifact.buffer,
    );
    expect(text.startsWith("\uFEFFsection,category,metric,value,notes")).toBe(
      true,
    );
    expect(text).toContain("Sales,KPI,Revenue Won,128500,amount");
    expect(text).toContain("Delivery,Project Load by Team,Platform,8,projects");
    expect(text).toContain("People Ops,KPI,Active Headcount,92,count");
    // Formula payload neutralized with leading apostrophe
    expect(text).toContain("'=HYPERLINK(");
  });

  it("generates a multi-sheet XLSX workbook with all 5 tabs", async () => {
    const snapshot = createSampleSnapshot();
    const artifact = await generateDashboardExport(snapshot, "xlsx");

    expect(artifact.contentType).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    expect(artifact.filename).toBe("koyadash-last_30_days-2026-06-30.xlsx");

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(artifact.buffer) as unknown as ExcelJS.Buffer);

    expect(wb.worksheets.map((s) => s.name)).toEqual([
      "Summary",
      "Breakdowns",
      "AI Insights",
      "Data Warnings",
      "Metadata",
    ]);

    const aiSheet = wb.getWorksheet("AI Insights")!;
    const anomalyRow = aiSheet.getRow(4);
    expect(String(anomalyRow.getCell(2).value)).toMatch(/^'=HYPERLINK/);
  });

  it("generates a valid PDF binary document", async () => {
    const snapshot = createSampleSnapshot({
      activeRun: {
        id: "99999999-8888-7777-6666-555555555555",
        periodKey: "last_30_days",
        periodLabel: "Last 30 days",
        periodStart: "2026-05-31",
        periodEnd: "2026-06-30",
        referenceDate: "2026-06-30",
        status: "running",
        executedAt: "2026-06-30T09:00:00Z",
        updatedAt: "2026-06-30T09:00:05Z",
      },
    });
    const artifact = await generateDashboardExport(snapshot, "pdf");

    expect(artifact.contentType).toBe("application/pdf");
    expect(artifact.filename).toBe("koyadash-last_30_days-2026-06-30.pdf");
    expect(artifact.buffer.byteLength).toBeGreaterThan(2_000);

    const header = new TextDecoder().decode(artifact.buffer.slice(0, 5));
    expect(header).toBe("%PDF-");
  });
});
