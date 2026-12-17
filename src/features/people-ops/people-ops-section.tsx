import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { KpiCard } from "@/components/shared/kpi-card";
import { HeadcountByDeptChart } from "@/features/people-ops/headcount-by-dept-chart";
import {
  formatDays,
  formatInteger,
  formatPercent,
} from "@/lib/format";
import type { PeopleOpsMetricsView } from "@/types/dashboard";

interface PeopleOpsSectionProps {
  metrics: PeopleOpsMetricsView;
}

export function PeopleOpsSection({ metrics }: PeopleOpsSectionProps) {
  const attritionTone =
    metrics.attritionRate === null
      ? "default"
      : metrics.attritionRate <= 0.05
        ? "success"
        : metrics.attritionRate <= 0.12
          ? "warning"
          : "error";

  return (
    <section aria-labelledby="people-ops-heading" className="space-y-4">
      <div>
        <h2
          id="people-ops-heading"
          className="font-display text-[22px] text-[#111111]"
        >
          People Ops
        </h2>
        <p className="text-[13px] text-[#6b7280]">
          Hiring funnel velocity, retention, and active workforce distribution
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active headcount"
          value={formatInteger(metrics.activeHeadcount)}
          sublabel="Active at period end"
        />
        <KpiCard
          label="Applications"
          value={formatInteger(metrics.applications)}
        />
        <KpiCard
          label="Offers accepted"
          value={formatInteger(metrics.offersAccepted)}
        />
        <KpiCard
          label="New hires"
          value={formatInteger(metrics.newHires)}
          tone={metrics.newHires > 0 ? "success" : "default"}
        />
        <KpiCard
          label="Exits"
          value={formatInteger(metrics.exits)}
          tone={metrics.exits > 0 ? "warning" : "default"}
        />
        <KpiCard
          label="Time to hire"
          value={formatDays(metrics.timeToHireDays)}
          sublabel="Application to start date"
        />
        <KpiCard
          label="Offer acceptance time"
          value={formatDays(metrics.offerAcceptanceTimeDays)}
          sublabel="Application to offer accepted"
        />
        <KpiCard
          label="Attrition rate"
          value={formatPercent(metrics.attritionRate)}
          tone={attritionTone}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Headcount by department</CardTitle>
          <CardDescription>
            Active employees by department at the end of the selected period
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HeadcountByDeptChart data={metrics.headcountByDepartment} />
        </CardContent>
      </Card>
    </section>
  );
}
