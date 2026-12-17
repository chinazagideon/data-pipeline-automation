import type { ResolvedPeriodWindow } from "@/lib/dates";

export interface BreakdownDatum {
  name: string;
  value: number;
}

export interface ReportRunMeta {
  id: string;
  periodKey: string;
  periodLabel: string;
  periodStart: string;
  periodEnd: string;
  referenceDate: string;
  status: string;
  executedAt: string;
  updatedAt: string;
}

export interface SalesMetricsView {
  totalLeads: number;
  closedWonDeals: number;
  closedLostDeals: number;
  pipelineValue: number;
  revenueWon: number;
  winRate: number | null;
  marketingSpend: number;
  costPerLead: number | null;
  revenueByLeadSource: BreakdownDatum[];
}

export interface DeliveryMetricsView {
  activeProjects: number;
  completedProjects: number;
  blockedProjects: number;
  onTimeCompletionRate: number | null;
  averageDelayDays: number | null;
  budgetVariance: number;
  overBudgetProjects: number;
  loadByTeam: BreakdownDatum[];
}

export interface PeopleOpsMetricsView {
  applications: number;
  offersAccepted: number;
  newHires: number;
  exits: number;
  activeHeadcount: number;
  timeToHireDays: number | null;
  offerAcceptanceTimeDays: number | null;
  attritionRate: number | null;
  headcountByDepartment: BreakdownDatum[];
}

export interface AiInsightsView {
  executiveSummary: string;
  trends: string[];
  anomalies: string[];
  operationalRisks: string[];
  recommendedActions: string[];
  modelName: string | null;
  generatedAt: string;
}

export interface DataQualityWarningView {
  id: string;
  sourceDomain: string;
  warningType: string;
  sourceRecordId: string | null;
  fieldName: string | null;
  message: string;
  createdAt: string;
}

export interface DashboardSnapshot {
  selectedPeriod: ResolvedPeriodWindow;
  /** Latest completed run backing the displayed KPIs, insights, and warnings */
  run: ReportRunMeta | null;
  /** Newer in-flight run (status = "running") for this period, if any */
  activeRun: ReportRunMeta | null;
  sales: SalesMetricsView | null;
  delivery: DeliveryMetricsView | null;
  peopleOps: PeopleOpsMetricsView | null;
  aiInsights: AiInsightsView | null;
  warnings: DataQualityWarningView[];
}
