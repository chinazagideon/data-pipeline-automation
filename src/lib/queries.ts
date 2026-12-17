import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getFallbackReferenceDate } from "@/lib/env";
import {
  formatDateRangeLabel,
  isIsoDateString,
  isPresetPeriodKey,
  resolveCustomWindow,
  resolvePresetWindow,
  type ResolvedPeriodWindow,
} from "@/lib/dates";
import {
  aiInsightsRowSchema,
  dataQualityWarningRowSchema,
  periodMetricsRowSchema,
  reportRunRowSchema,
} from "@/lib/schemas";
import type {
  AiInsightsView,
  BreakdownDatum,
  DashboardSnapshot,
  DataQualityWarningView,
  DeliveryMetricsView,
  PeopleOpsMetricsView,
  ReportRunMeta,
  SalesMetricsView,
} from "@/types/dashboard";

const MAX_WARNINGS_PER_RUN = 200;

function toSortedBreakdown(
  record: Record<string, number>,
): BreakdownDatum[] {
  return Object.entries(record)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name));
}

/**
 * Resolves the active reference date dynamically from the latest report_runs row,
 * falling back to REPORT_REFERENCE_DATE env var only when report_runs is empty.
 */
export async function getLatestReferenceDate(): Promise<string> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("report_runs")
    .select("reference_date")
    .order("executed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error(
      JSON.stringify({
        component: "queries",
        operation: "getLatestReferenceDate",
        error_code: error.code,
        message: error.message,
      }),
    );
    throw new Error(`Failed to fetch reference date from Supabase: ${error.message}`);
  }

  if (data?.reference_date && isIsoDateString(data.reference_date)) {
    return data.reference_date;
  }

  const fallback = getFallbackReferenceDate();
  if (fallback) {
    return fallback;
  }

  return new Date().toISOString().slice(0, 10);
}

export async function getReportRunById(
  runId: string,
): Promise<ReportRunMeta | null> {
  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("report_runs")
    .select(
      "id, period_key, period_label, period_start, period_end, reference_date, status, executed_at, updated_at, data_hash",
    )
    .eq("id", runId)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed to fetch report run ${runId}: ${error.message}`);
  }
  if (!data) {
    return null;
  }

  const parsed = reportRunRowSchema.parse(data);
  return {
    id: parsed.id,
    periodKey: parsed.period_key,
    periodLabel: parsed.period_label,
    periodStart: parsed.period_start,
    periodEnd: parsed.period_end,
    referenceDate: parsed.reference_date,
    status: parsed.status,
    executedAt: parsed.executed_at,
    updatedAt: parsed.updated_at,
  };
}

const COMPLETED_STATUSES = ["completed", "success", "succeeded"] as const;
const RUNNING_STATUSES = ["running", "pending", "in_progress"] as const;

export function isCompletedRunStatus(status: string): boolean {
  const normalized = status.trim().toLowerCase();
  return (COMPLETED_STATUSES as readonly string[]).includes(normalized);
}

function buildResolvedPeriodFromRun(run: ReportRunMeta): ResolvedPeriodWindow {
  if (isPresetPeriodKey(run.periodKey)) {
    const preset = resolvePresetWindow(run.periodKey, run.referenceDate);
    return {
      ...preset,
      periodStart: run.periodStart,
      periodEnd: run.periodEnd,
      label:
        run.periodLabel ||
        `${preset.shortLabel} (${formatDateRangeLabel(run.periodStart, run.periodEnd)})`,
    };
  }

  if (isIsoDateString(run.periodStart) && isIsoDateString(run.periodEnd)) {
    const custom = resolveCustomWindow(
      run.periodStart,
      run.periodEnd,
      run.referenceDate,
    );
    return {
      ...custom,
      dbPeriodKey: run.periodKey,
      label: run.periodLabel || custom.label,
    };
  }

  return {
    periodKey: "custom",
    dbPeriodKey: run.periodKey,
    shortLabel: run.periodLabel || run.periodKey,
    label: run.periodLabel || run.periodKey,
    periodStart: run.periodStart,
    periodEnd: run.periodEnd,
    referenceDate: run.referenceDate,
  };
}

function mapReportRun(raw: unknown): ReportRunMeta {
  const parsed = reportRunRowSchema.parse(raw);
  return {
    id: parsed.id,
    periodKey: parsed.period_key,
    periodLabel: parsed.period_label,
    periodStart: parsed.period_start,
    periodEnd: parsed.period_end,
    referenceDate: parsed.reference_date,
    status: parsed.status,
    executedAt: parsed.executed_at,
    updatedAt: parsed.updated_at,
  };
}

async function findRunsForPeriod(
  period: ResolvedPeriodWindow,
): Promise<{ completedRun: ReportRunMeta | null; activeRun: ReportRunMeta | null }> {
  const supabase = createSupabaseServerClient();

  const buildBaseQuery = () => {
    let q = supabase
      .from("report_runs")
      .select(
        "id, period_key, period_label, period_start, period_end, reference_date, status, executed_at, updated_at, data_hash",
      )
      .order("executed_at", { ascending: false })
      .limit(1);

    if (period.periodKey === "custom") {
      q = q
        .eq("period_start", period.periodStart)
        .eq("period_end", period.periodEnd);
    } else {
      q = q.eq("period_key", period.dbPeriodKey);
    }
    return q;
  };

  const [completedRes, runningRes] = await Promise.all([
    buildBaseQuery().in("status", [...COMPLETED_STATUSES]).maybeSingle(),
    buildBaseQuery().in("status", [...RUNNING_STATUSES]).maybeSingle(),
  ]);

  if (completedRes.error) {
    console.error(
      JSON.stringify({
        component: "queries",
        operation: "findRunsForPeriod.completed",
        period_key: period.dbPeriodKey,
        error_code: completedRes.error.code,
        message: completedRes.error.message,
      }),
    );
    throw new Error(`Failed to load completed report run: ${completedRes.error.message}`);
  }

  if (runningRes.error) {
    console.error(
      JSON.stringify({
        component: "queries",
        operation: "findRunsForPeriod.running",
        period_key: period.dbPeriodKey,
        error_code: runningRes.error.code,
        message: runningRes.error.message,
      }),
    );
    throw new Error(`Failed to check active report run: ${runningRes.error.message}`);
  }

  const completedRun = completedRes.data ? mapReportRun(completedRes.data) : null;
  const candidateRunning = runningRes.data ? mapReportRun(runningRes.data) : null;

  // Only treat a running row as active if it is newer than the latest completed run
  const activeRun =
    candidateRunning &&
    (!completedRun || candidateRunning.executedAt >= completedRun.executedAt)
      ? candidateRunning
      : null;

  return { completedRun, activeRun };
}

async function hydrateSnapshotForRun(
  run: ReportRunMeta,
  selectedPeriod: ResolvedPeriodWindow,
  activeRun: ReportRunMeta | null,
): Promise<DashboardSnapshot> {
  const supabase = createSupabaseServerClient();

  const [metricsRes, insightsRes, warningsRes] = await Promise.all([
    supabase
      .from("period_metrics")
      .select("*")
      .eq("run_id", run.id)
      .limit(1)
      .maybeSingle(),
    supabase
      .from("ai_insights")
      .select("*")
      .eq("run_id", run.id)
      .limit(1)
      .maybeSingle(),
    supabase
      .from("data_quality_warnings")
      .select(
        "id, run_id, source_domain, warning_type, source_record_id, field_name, message, created_at",
      )
      .eq("run_id", run.id)
      .order("created_at", { ascending: true })
      .limit(MAX_WARNINGS_PER_RUN),
  ]);

  if (metricsRes.error) {
    throw new Error(`Failed to load period_metrics: ${metricsRes.error.message}`);
  }
  if (insightsRes.error) {
    throw new Error(`Failed to load ai_insights: ${insightsRes.error.message}`);
  }
  if (warningsRes.error) {
    throw new Error(
      `Failed to load data_quality_warnings: ${warningsRes.error.message}`,
    );
  }

  let sales: SalesMetricsView | null = null;
  let delivery: DeliveryMetricsView | null = null;
  let peopleOps: PeopleOpsMetricsView | null = null;

  if (metricsRes.data) {
    const m = periodMetricsRowSchema.parse(metricsRes.data);
    sales = {
      totalLeads: m.sales_total_leads,
      closedWonDeals: m.sales_closed_won_deals,
      closedLostDeals: m.sales_closed_lost_deals,
      pipelineValue: m.sales_pipeline_value,
      revenueWon: m.sales_revenue_won,
      winRate: m.sales_win_rate,
      marketingSpend: m.sales_marketing_spend,
      costPerLead: m.sales_cost_per_lead,
      revenueByLeadSource: toSortedBreakdown(m.sales_revenue_by_lead_source),
    };
    delivery = {
      activeProjects: m.delivery_active_projects,
      completedProjects: m.delivery_completed_projects,
      blockedProjects: m.delivery_blocked_projects,
      onTimeCompletionRate: m.delivery_on_time_completion_rate,
      averageDelayDays: m.delivery_average_delay_days,
      budgetVariance: m.delivery_budget_variance,
      overBudgetProjects: m.delivery_over_budget_projects,
      loadByTeam: toSortedBreakdown(m.delivery_load_by_team),
    };
    peopleOps = {
      applications: m.people_applications,
      offersAccepted: m.people_offers_accepted,
      newHires: m.people_new_hires,
      exits: m.people_exits,
      activeHeadcount: m.people_active_headcount,
      timeToHireDays: m.people_time_to_hire_days,
      offerAcceptanceTimeDays: m.people_offer_acceptance_time_days,
      attritionRate: m.people_attrition_rate,
      headcountByDepartment: toSortedBreakdown(m.people_headcount_by_department),
    };
  }

  let aiInsights: AiInsightsView | null = null;
  if (insightsRes.data) {
    const ai = aiInsightsRowSchema.parse(insightsRes.data);
    aiInsights = {
      executiveSummary: ai.executive_summary,
      trends: ai.trends,
      anomalies: ai.anomalies,
      operationalRisks: ai.operational_risks,
      recommendedActions: ai.recommended_actions,
      modelName: ai.model_name,
      generatedAt: ai.generated_at,
    };
  }

  const warnings: DataQualityWarningView[] = (warningsRes.data ?? []).map(
    (row) => {
      const w = dataQualityWarningRowSchema.parse(row);
      return {
        id: w.id,
        sourceDomain: w.source_domain,
        warningType: w.warning_type,
        sourceRecordId: w.source_record_id,
        fieldName: w.field_name,
        message: w.message,
        createdAt: w.created_at,
      };
    },
  );

  return {
    selectedPeriod,
    run,
    activeRun,
    sales,
    delivery,
    peopleOps,
    aiInsights,
    warnings,
  };
}

/**
 * Fetches the full period snapshot from the 4 summary tables in parallel
 * (latest completed report_runs -> period_metrics + ai_insights + data_quality_warnings).
 */
export async function getDashboardSnapshot(
  selectedPeriod: ResolvedPeriodWindow,
): Promise<DashboardSnapshot> {
  const { completedRun: run, activeRun } = await findRunsForPeriod(selectedPeriod);

  if (!run) {
    return {
      selectedPeriod,
      run: null,
      activeRun,
      sales: null,
      delivery: null,
      peopleOps: null,
      aiInsights: null,
      warnings: [],
    };
  }

  return hydrateSnapshotForRun(run, selectedPeriod, activeRun);
}

/**
 * Fetches a full snapshot pinned to a specific report_runs.id.
 * Returns { run: null, snapshot: null } if the run does not exist,
 * or { run, snapshot: null } if the run is not yet completed.
 */
export async function getDashboardSnapshotByRunId(runId: string): Promise<{
  run: ReportRunMeta | null;
  snapshot: DashboardSnapshot | null;
}> {
  const run = await getReportRunById(runId);
  if (!run) {
    return { run: null, snapshot: null };
  }
  if (!isCompletedRunStatus(run.status)) {
    return { run, snapshot: null };
  }

  const selectedPeriod = buildResolvedPeriodFromRun(run);
  const snapshot = await hydrateSnapshotForRun(run, selectedPeriod, null);
  return { run, snapshot };
}
