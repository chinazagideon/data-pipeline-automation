import { EmptyState } from "@/components/shared/empty-state";
import { ReferenceDateBadge } from "@/components/shared/reference-date-badge";
import { AiInsightsPanel } from "@/features/ai-insights/ai-insights-panel";
import { UserMenu } from "@/features/auth/user-menu";
import { DataQualityBanner } from "@/features/data-quality/data-quality-banner";
import { ExportMenu } from "@/features/export/export-menu";
import { PeopleOpsSection } from "@/features/people-ops/people-ops-section";
import { PeriodSelector } from "@/features/period-selector/period-selector";
import { DeliverySection } from "@/features/project-delivery/delivery-section";
import { SalesSection } from "@/features/sales/sales-section";
import { requireAuthenticatedUser } from "@/lib/auth/server";
import {
  formatDateRangeLabel,
  parseDashboardPeriodParams,
} from "@/lib/dates";
import {
  getDashboardSnapshot,
  getLatestReferenceDate,
} from "@/lib/queries";

export const dynamic = "force-dynamic";

interface DashboardPageProps {
  searchParams: Promise<{
    period?: string | string[];
    start?: string | string[];
    end?: string | string[];
  }>;
}

export default async function DashboardPage({
  searchParams,
}: DashboardPageProps) {
  const user = await requireAuthenticatedUser();
  const resolvedSearchParams = await searchParams;
  const referenceDate = await getLatestReferenceDate();
  const selectedPeriod = parseDashboardPeriodParams(
    resolvedSearchParams,
    referenceDate,
  );
  const snapshot = await getDashboardSnapshot(selectedPeriod);

  const activeRangeLabel = formatDateRangeLabel(
    snapshot.run?.periodStart ?? selectedPeriod.periodStart,
    snapshot.run?.periodEnd ?? selectedPeriod.periodEnd,
  );

  const hasMetrics =
    snapshot.sales !== null &&
    snapshot.delivery !== null &&
    snapshot.peopleOps !== null;

  return (
    <div className="min-h-screen bg-[#ffffff]">
      {/* Sticky Top Control & Trust Strip */}
      <header className="sticky top-0 z-30 border-b border-[#e5e7eb] bg-[#ffffff]/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1200px] px-4 py-4 sm:px-6">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#111111] text-[14px] font-semibold text-[#ffffff]"
                  aria-hidden="true"
                >
                  K
                </div>
                <div>
                  <h1 className="font-display text-[19px] leading-tight text-[#111111]">
                    Koya Talent Operations
                  </h1>
                  <p className="text-[12.5px] text-[#6b7280]">
                    Reporting window: {activeRangeLabel}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <ReferenceDateBadge
                  referenceDate={snapshot.run?.referenceDate ?? referenceDate}
                  lastSyncedAt={
                    snapshot.run?.updatedAt ?? snapshot.run?.executedAt ?? null
                  }
                  runStatus={
                    snapshot.activeRun ? "running" : (snapshot.run?.status ?? null)
                  }
                />
                <ExportMenu
                  runId={snapshot.run?.id ?? null}
                  hasMetrics={hasMetrics}
                  isRefreshing={snapshot.activeRun !== null}
                  lastSyncedAt={
                    snapshot.run?.updatedAt ?? snapshot.run?.executedAt ?? null
                  }
                  periodLabel={selectedPeriod.shortLabel}
                />
                <UserMenu email={user.email ?? "Signed in"} />
              </div>
            </div>

            <PeriodSelector
              selectedPeriod={selectedPeriod}
              hasExistingRun={snapshot.run !== null}
              activeRunId={snapshot.activeRun?.id ?? null}
            />
          </div>
        </div>
      </header>

      {/* Main Executive Dashboard Body */}
      <main className="mx-auto max-w-[1200px] space-y-8 px-4 py-7 sm:px-6">
        <DataQualityBanner warnings={snapshot.warnings} />

        {hasMetrics ? (
          <>
            <AiInsightsPanel insights={snapshot.aiInsights} />

            <div className="space-y-8 border-t border-[#f3f4f6] pt-7">
              <SalesSection metrics={snapshot.sales!} />
              <div className="border-t border-[#f3f4f6] pt-7">
                <DeliverySection metrics={snapshot.delivery!} />
              </div>
              <div className="border-t border-[#f3f4f6] pt-7">
                <PeopleOpsSection metrics={snapshot.peopleOps!} />
              </div>
            </div>
          </>
        ) : (
          <EmptyState
            title={`No report snapshot yet for ${selectedPeriod.shortLabel}`}
            description={`No computed metrics were found in Supabase for ${activeRangeLabel}. A workflow run is triggered automatically — once complete, the dashboard will refresh live.`}
          />
        )}
      </main>
    </div>
  );
}
