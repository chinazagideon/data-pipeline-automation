import React from "react";
import {
  Document,
  Page,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import { formatDateRangeLabel, formatShortDate } from "@/lib/dates";
import {
  formatAmount,
  formatDays,
  formatInteger,
  formatPercent,
  formatSignedAmount,
  formatSyncTimestamp,
} from "@/lib/format";
import {
  buildExportFilename,
  type ExportArtifact,
} from "@/lib/export/types";
import type { BreakdownDatum, DashboardSnapshot } from "@/types/dashboard";

const styles = StyleSheet.create({
  page: {
    paddingTop: 32,
    paddingBottom: 46,
    paddingHorizontal: 32,
    backgroundColor: "#ffffff",
    color: "#111111",
    fontFamily: "Helvetica",
    fontSize: 9.5,
    lineHeight: 1.4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1.5,
    borderBottomColor: "#111111",
    paddingBottom: 12,
    marginBottom: 14,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandBadge: {
    width: 24,
    height: 24,
    borderRadius: 5,
    backgroundColor: "#111111",
    alignItems: "center",
    justifyContent: "center",
  },
  brandBadgeText: {
    color: "#ffffff",
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
  },
  title: {
    fontSize: 15,
    fontFamily: "Helvetica-Bold",
    color: "#111111",
  },
  subtitle: {
    fontSize: 9,
    color: "#6b7280",
    marginTop: 2,
  },
  metaBlock: {
    alignItems: "flex-end",
  },
  metaText: {
    fontSize: 8.5,
    color: "#374151",
  },
  metaMuted: {
    fontSize: 8,
    color: "#6b7280",
    marginTop: 2,
  },
  noticeBox: {
    backgroundColor: "#f8f9fa",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 4,
    padding: 8,
    marginBottom: 12,
  },
  noticeText: {
    fontSize: 8.5,
    color: "#374151",
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#111111",
    marginBottom: 8,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  summaryCard: {
    backgroundColor: "#f8f9fa",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 5,
    padding: 10,
    marginBottom: 10,
  },
  summaryBody: {
    fontSize: 9.5,
    color: "#1f2937",
    lineHeight: 1.45,
  },
  twoColGrid: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 8,
  },
  colCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 5,
    padding: 8,
  },
  colHeading: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#111111",
    marginBottom: 4,
    textTransform: "uppercase",
  },
  bulletRow: {
    flexDirection: "row",
    gap: 5,
    marginBottom: 3,
  },
  bulletDot: {
    fontSize: 8.5,
    color: "#6b7280",
  },
  bulletText: {
    flex: 1,
    fontSize: 8.5,
    color: "#374151",
    lineHeight: 1.35,
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginBottom: 10,
  },
  kpiCard: {
    width: "23.6%",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 5,
    padding: 8,
    backgroundColor: "#ffffff",
  },
  kpiLabel: {
    fontSize: 7.5,
    color: "#6b7280",
    marginBottom: 3,
  },
  kpiValue: {
    fontSize: 12.5,
    fontFamily: "Helvetica-Bold",
    color: "#111111",
  },
  chartCard: {
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 5,
    padding: 10,
  },
  chartTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#374151",
    marginBottom: 6,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 5,
  },
  barLabel: {
    width: 115,
    fontSize: 8.5,
    color: "#374151",
  },
  barTrack: {
    flex: 1,
    marginHorizontal: 8,
  },
  barValue: {
    width: 65,
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
    color: "#111111",
  },
  warningRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
    paddingVertical: 4,
    gap: 8,
  },
  warningDomain: {
    width: 80,
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#374151",
  },
  warningType: {
    width: 105,
    fontSize: 8,
    color: "#6b7280",
  },
  warningMsg: {
    flex: 1,
    fontSize: 8,
    color: "#1f2937",
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 32,
    right: 32,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: "#6b7280",
  },
});

interface KpiItem {
  label: string;
  value: string;
}

function KpiGrid({ items }: { items: KpiItem[] }) {
  return (
    <View style={styles.kpiGrid}>
      {items.map((item) => (
        <View key={item.label} style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>{item.label}</Text>
          <Text style={styles.kpiValue}>{item.value}</Text>
        </View>
      ))}
    </View>
  );
}

function HorizontalBarChart({
  title,
  data,
  formatValue,
}: {
  title: string;
  data: BreakdownDatum[];
  formatValue: (value: number) => string;
}) {
  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const topItems = data.slice(0, 8);

  return (
    <View style={styles.chartCard} wrap={false}>
      <Text style={styles.chartTitle}>{title}</Text>
      {topItems.length === 0 ? (
        <Text style={styles.metaMuted}>No breakdown data available.</Text>
      ) : (
        topItems.map((item) => {
          const pct = Math.max(0, Math.min(100, (item.value / maxVal) * 100));
          return (
            <View key={item.name} style={styles.barRow}>
              <Text style={styles.barLabel}>{item.name}</Text>
              <View style={styles.barTrack}>
                <Svg width="100%" height={8} viewBox="0 0 200 8">
                  <Rect x={0} y={0} width={200} height={8} rx={3} fill="#f3f4f6" />
                  <Rect
                    x={0}
                    y={0}
                    width={Math.max(2, (pct / 100) * 200)}
                    height={8}
                    rx={3}
                    fill="#111111"
                  />
                </Svg>
              </View>
              <Text style={styles.barValue}>{formatValue(item.value)}</Text>
            </View>
          );
        })
      )}
    </View>
  );
}

function InsightListCard({ title, items }: { title: string; items: string[] }) {
  return (
    <View style={styles.colCard}>
      <Text style={styles.colHeading}>{title}</Text>
      {items.length === 0 ? (
        <Text style={styles.metaMuted}>None reported</Text>
      ) : (
        items.slice(0, 5).map((item, idx) => (
          <View key={`${title}-${idx}`} style={styles.bulletRow}>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.bulletText}>{item}</Text>
          </View>
        ))
      )}
    </View>
  );
}

function DashboardPdfDocument({ snapshot }: { snapshot: DashboardSnapshot }) {
  const periodStart = snapshot.run?.periodStart ?? snapshot.selectedPeriod.periodStart;
  const periodEnd = snapshot.run?.periodEnd ?? snapshot.selectedPeriod.periodEnd;
  const rangeLabel = formatDateRangeLabel(periodStart, periodEnd);
  const referenceDate =
    snapshot.run?.referenceDate ?? snapshot.selectedPeriod.referenceDate;
  const lastSynced = formatSyncTimestamp(
    snapshot.run?.updatedAt ?? snapshot.run?.executedAt ?? null,
  );
  const runIdShort = snapshot.run?.id ? snapshot.run.id.slice(0, 8) : "N/A";

  const salesKpis: KpiItem[] = snapshot.sales
    ? [
        { label: "Revenue Won", value: formatAmount(snapshot.sales.revenueWon) },
        { label: "Pipeline Value", value: formatAmount(snapshot.sales.pipelineValue) },
        { label: "Win Rate", value: formatPercent(snapshot.sales.winRate) },
        { label: "Total Leads", value: formatInteger(snapshot.sales.totalLeads) },
        { label: "Closed Won", value: formatInteger(snapshot.sales.closedWonDeals) },
        { label: "Closed Lost", value: formatInteger(snapshot.sales.closedLostDeals) },
        { label: "Marketing Spend", value: formatAmount(snapshot.sales.marketingSpend) },
        { label: "Cost Per Lead", value: formatAmount(snapshot.sales.costPerLead) },
      ]
    : [];

  const deliveryKpis: KpiItem[] = snapshot.delivery
    ? [
        { label: "Active Projects", value: formatInteger(snapshot.delivery.activeProjects) },
        { label: "Completed Projects", value: formatInteger(snapshot.delivery.completedProjects) },
        { label: "Blocked Projects", value: formatInteger(snapshot.delivery.blockedProjects) },
        { label: "On-Time Rate", value: formatPercent(snapshot.delivery.onTimeCompletionRate) },
        { label: "Avg Delay", value: formatDays(snapshot.delivery.averageDelayDays) },
        { label: "Budget Variance", value: formatSignedAmount(snapshot.delivery.budgetVariance) },
        { label: "Over Budget", value: formatInteger(snapshot.delivery.overBudgetProjects) },
      ]
    : [];

  const peopleKpis: KpiItem[] = snapshot.peopleOps
    ? [
        { label: "Active Headcount", value: formatInteger(snapshot.peopleOps.activeHeadcount) },
        { label: "Applications", value: formatInteger(snapshot.peopleOps.applications) },
        { label: "Offers Accepted", value: formatInteger(snapshot.peopleOps.offersAccepted) },
        { label: "New Hires", value: formatInteger(snapshot.peopleOps.newHires) },
        { label: "Exits", value: formatInteger(snapshot.peopleOps.exits) },
        { label: "Time to Hire", value: formatDays(snapshot.peopleOps.timeToHireDays) },
        { label: "Offer Acceptance", value: formatDays(snapshot.peopleOps.offerAcceptanceTimeDays) },
        { label: "Attrition Rate", value: formatPercent(snapshot.peopleOps.attritionRate) },
      ]
    : [];

  const visibleWarnings = snapshot.warnings.slice(0, 15);

  return (
    <Document
      title={`Koya Talent Operations — ${rangeLabel}`}
      author="Koya Talent Operations"
      subject="Executive Dashboard Export"
    >
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.brandBadge}>
              <Text style={styles.brandBadgeText}>K</Text>
            </View>
            <View>
              <Text style={styles.title}>Koya Talent Operations</Text>
              <Text style={styles.subtitle}>
                Executive Report · {snapshot.selectedPeriod.shortLabel} ({rangeLabel})
              </Text>
            </View>
          </View>
          <View style={styles.metaBlock}>
            <Text style={styles.metaText}>
              Reference date: {formatShortDate(referenceDate)}
            </Text>
            <Text style={styles.metaMuted}>Last synced: {lastSynced}</Text>
          </View>
        </View>

        {snapshot.activeRun ? (
          <View style={styles.noticeBox}>
            <Text style={styles.noticeText}>
              Note: A newer report refresh is currently in progress. This export
              reflects the latest completed snapshot ({lastSynced}).
            </Text>
          </View>
        ) : null}

        {/* AI Insights */}
        {snapshot.aiInsights ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>AI Executive Insights</Text>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryBody}>
                {snapshot.aiInsights.executiveSummary}
              </Text>
            </View>
            <View style={styles.twoColGrid} wrap={false}>
              <InsightListCard title="Key Trends" items={snapshot.aiInsights.trends} />
              <InsightListCard title="Anomalies" items={snapshot.aiInsights.anomalies} />
            </View>
            <View style={styles.twoColGrid} wrap={false}>
              <InsightListCard
                title="Operational Risks"
                items={snapshot.aiInsights.operationalRisks}
              />
              <InsightListCard
                title="Recommended Actions"
                items={snapshot.aiInsights.recommendedActions}
              />
            </View>
          </View>
        ) : null}

        {/* Sales Section */}
        {snapshot.sales ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Sales Performance</Text>
            <KpiGrid items={salesKpis} />
            <HorizontalBarChart
              title="Revenue by Lead Source"
              data={snapshot.sales.revenueByLeadSource}
              formatValue={formatAmount}
            />
          </View>
        ) : null}

        {/* Delivery Section */}
        {snapshot.delivery ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>Project Delivery</Text>
            <KpiGrid items={deliveryKpis} />
            <HorizontalBarChart
              title="Project Load by Team"
              data={snapshot.delivery.loadByTeam}
              formatValue={formatInteger}
            />
          </View>
        ) : null}

        {/* People Ops Section */}
        {snapshot.peopleOps ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>People Operations</Text>
            <KpiGrid items={peopleKpis} />
            <HorizontalBarChart
              title="Headcount by Department"
              data={snapshot.peopleOps.headcountByDepartment}
              formatValue={formatInteger}
            />
          </View>
        ) : null}

        {/* Data Quality Warnings */}
        <View style={styles.section} wrap={false}>
          <Text style={styles.sectionTitle}>
            Data Quality Warnings ({snapshot.warnings.length})
          </Text>
          {visibleWarnings.length === 0 ? (
            <Text style={styles.metaMuted}>
              No data quality warnings were recorded for this run.
            </Text>
          ) : (
            <View>
              {visibleWarnings.map((warning) => (
                <View key={warning.id} style={styles.warningRow}>
                  <Text style={styles.warningDomain}>{warning.sourceDomain}</Text>
                  <Text style={styles.warningType}>{warning.warningType}</Text>
                  <Text style={styles.warningMsg}>{warning.message}</Text>
                </View>
              ))}
              {snapshot.warnings.length > visibleWarnings.length ? (
                <Text style={styles.metaMuted}>
                  Showing {visibleWarnings.length} of {snapshot.warnings.length}{" "}
                  warnings. Download the Excel (.xlsx) workbook for the complete list.
                </Text>
              ) : null}
            </View>
          )}
        </View>

        {/* Fixed Traceability Footer */}
        <View style={styles.footer} fixed>
          <Text>
            Koya Talent Operations · Run {runIdShort} · Window {periodStart} to{" "}
            {periodEnd}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Page ${pageNumber} of ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}

export async function generatePdfExport(
  snapshot: DashboardSnapshot,
): Promise<ExportArtifact> {
  const rawBuffer = await renderToBuffer(
    <DashboardPdfDocument snapshot={snapshot} />,
  );

  return {
    format: "pdf",
    buffer: new Uint8Array(rawBuffer),
    contentType: "application/pdf",
    filename: buildExportFilename(snapshot, "pdf"),
  };
}
