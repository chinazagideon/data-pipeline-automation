import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { KpiCard } from "@/components/shared/kpi-card";
import { TeamLoadChart } from "@/features/project-delivery/team-load-chart";
import {
  formatDays,
  formatInteger,
  formatPercent,
  formatSignedAmount,
} from "@/lib/format";
import type { DeliveryMetricsView } from "@/types/dashboard";

interface DeliverySectionProps {
  metrics: DeliveryMetricsView;
}

export function DeliverySection({ metrics }: DeliverySectionProps) {
  const onTimeTone =
    metrics.onTimeCompletionRate === null
      ? "default"
      : metrics.onTimeCompletionRate >= 0.85
        ? "success"
        : metrics.onTimeCompletionRate >= 0.65
          ? "warning"
          : "error";

  const budgetTone =
    metrics.budgetVariance > 0
      ? "error"
      : metrics.budgetVariance < 0
        ? "success"
        : "default";

  return (
    <section aria-labelledby="delivery-heading" className="space-y-4">
      <div>
        <h2
          id="delivery-heading"
          className="font-display text-[22px] text-[#111111]"
        >
          Project Delivery
        </h2>
        <p className="text-[13px] text-[#6b7280]">
          Execution throughput, schedule adherence, and budget control
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active projects"
          value={formatInteger(metrics.activeProjects)}
        />
        <KpiCard
          label="Completed projects"
          value={formatInteger(metrics.completedProjects)}
        />
        <KpiCard
          label="Blocked projects"
          value={formatInteger(metrics.blockedProjects)}
          tone={metrics.blockedProjects > 0 ? "error" : "success"}
        />
        <KpiCard
          label="On-time completion rate"
          value={formatPercent(metrics.onTimeCompletionRate)}
          tone={onTimeTone}
        />
        <KpiCard
          label="Average delay"
          value={formatDays(metrics.averageDelayDays)}
          sublabel="Late completed projects"
          tone={
            metrics.averageDelayDays !== null && metrics.averageDelayDays > 0
              ? "warning"
              : "default"
          }
        />
        <KpiCard
          label="Budget variance"
          value={formatSignedAmount(metrics.budgetVariance)}
          sublabel="Actual minus budgeted"
          tone={budgetTone}
        />
        <KpiCard
          label="Over-budget projects"
          value={formatInteger(metrics.overBudgetProjects)}
          tone={metrics.overBudgetProjects > 0 ? "error" : "success"}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Delivery load by team</CardTitle>
          <CardDescription>
            Active and completed projects distributed by delivery team
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TeamLoadChart data={metrics.loadByTeam} />
        </CardContent>
      </Card>
    </section>
  );
}
