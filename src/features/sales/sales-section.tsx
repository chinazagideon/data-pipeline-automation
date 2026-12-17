import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { KpiCard } from "@/components/shared/kpi-card";
import { RevenueBySourceChart } from "@/features/sales/revenue-by-source-chart";
import {
  formatAmount,
  formatInteger,
  formatPercent,
} from "@/lib/format";
import type { SalesMetricsView } from "@/types/dashboard";

interface SalesSectionProps {
  metrics: SalesMetricsView;
}

export function SalesSection({ metrics }: SalesSectionProps) {
  const winRateTone =
    metrics.winRate === null
      ? "default"
      : metrics.winRate >= 0.4
        ? "success"
        : metrics.winRate >= 0.25
          ? "warning"
          : "error";

  return (
    <section aria-labelledby="sales-heading" className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2
            id="sales-heading"
            className="font-display text-[22px] text-[#111111]"
          >
            Sales
          </h2>
          <p className="text-[13px] text-[#6b7280]">
            Pipeline conversion, won revenue, and acquisition efficiency
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Revenue won"
          value={formatAmount(metrics.revenueWon)}
          tone={metrics.revenueWon > 0 ? "success" : "default"}
        />
        <KpiCard
          label="Pipeline value"
          value={formatAmount(metrics.pipelineValue)}
          sublabel="Qualified & Proposal Sent"
        />
        <KpiCard
          label="Win rate"
          value={formatPercent(metrics.winRate)}
          tone={winRateTone}
          sublabel={`${formatInteger(metrics.closedWonDeals)} won / ${formatInteger(metrics.closedWonDeals + metrics.closedLostDeals)} closed`}
        />
        <KpiCard
          label="Total leads"
          value={formatInteger(metrics.totalLeads)}
        />
        <KpiCard
          label="Closed won deals"
          value={formatInteger(metrics.closedWonDeals)}
        />
        <KpiCard
          label="Closed lost deals"
          value={formatInteger(metrics.closedLostDeals)}
        />
        <KpiCard
          label="Marketing spend"
          value={formatAmount(metrics.marketingSpend)}
        />
        <KpiCard
          label="Cost per lead"
          value={formatAmount(metrics.costPerLead)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Revenue by lead source</CardTitle>
          <CardDescription>
            Closed-won revenue attributed by acquisition channel
          </CardDescription>
        </CardHeader>
        <CardContent>
          <RevenueBySourceChart data={metrics.revenueByLeadSource} />
        </CardContent>
      </Card>
    </section>
  );
}
