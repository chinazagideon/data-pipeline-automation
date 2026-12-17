import { z } from "zod";
import { isIsoDateString } from "@/lib/dates";

const finiteNumber = z.coerce.number().finite();
const nullableFiniteNumber = z
  .union([z.number(), z.string(), z.null()])
  .transform((val) => {
    if (val === null || val === "") return null;
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : null;
  });

/**
 * Parses flat key -> number maps from Supabase JSONB columns
 * (e.g. { Inbound: 11400, Partner: 13350, Outbound: 9450 }).
 */
export const numericMapSchema = z
  .record(z.string(), finiteNumber)
  .catch({});

/**
 * Normalizes AI insight lists stored as { items: string[] } (live DB shape)
 * or bare string[] into a clean string[].
 */
export const insightListSchema = z
  .union([
    z.object({ items: z.array(z.string()) }).transform((v) => v.items),
    z.array(z.string()),
  ])
  .catch([]);

export const reportRunRowSchema = z.object({
  id: z.string().uuid(),
  period_key: z.string(),
  period_label: z.string(),
  period_start: z.string(),
  period_end: z.string(),
  reference_date: z.string(),
  status: z.string(),
  executed_at: z.string(),
  updated_at: z.string(),
  data_hash: z.string().nullable(),
});

export const periodMetricsRowSchema = z.object({
  id: z.string().uuid(),
  run_id: z.string().uuid(),
  sales_total_leads: finiteNumber,
  sales_closed_won_deals: finiteNumber,
  sales_closed_lost_deals: finiteNumber,
  sales_pipeline_value: finiteNumber,
  sales_revenue_won: finiteNumber,
  sales_win_rate: nullableFiniteNumber,
  sales_marketing_spend: finiteNumber,
  sales_cost_per_lead: nullableFiniteNumber,
  sales_revenue_by_lead_source: numericMapSchema,
  delivery_active_projects: finiteNumber,
  delivery_completed_projects: finiteNumber,
  delivery_blocked_projects: finiteNumber,
  delivery_on_time_completion_rate: nullableFiniteNumber,
  delivery_average_delay_days: nullableFiniteNumber,
  delivery_budget_variance: finiteNumber,
  delivery_over_budget_projects: finiteNumber,
  delivery_load_by_team: numericMapSchema,
  people_applications: finiteNumber,
  people_offers_accepted: finiteNumber,
  people_new_hires: finiteNumber,
  people_exits: finiteNumber,
  people_active_headcount: finiteNumber,
  people_time_to_hire_days: nullableFiniteNumber,
  people_offer_acceptance_time_days: nullableFiniteNumber,
  people_attrition_rate: nullableFiniteNumber,
  people_headcount_by_department: numericMapSchema,
  calculated_at: z.string(),
});

export const aiInsightsRowSchema = z.object({
  id: z.string().uuid(),
  run_id: z.string().uuid(),
  executive_summary: z.string(),
  trends: insightListSchema,
  anomalies: insightListSchema,
  operational_risks: insightListSchema,
  recommended_actions: insightListSchema,
  model_name: z.string().nullable(),
  generated_at: z.string(),
});

export const dataQualityWarningRowSchema = z.object({
  id: z.string().uuid(),
  run_id: z.string().uuid(),
  source_domain: z.string(),
  warning_type: z.string(),
  source_record_id: z.string().nullable(),
  field_name: z.string().nullable(),
  message: z.string(),
  created_at: z.string(),
});

export const triggerReportRequestSchema = z
  .object({
    period_key: z.enum(["last_30_days", "last_90_days", "ytd", "custom"]),
    custom_start: z.string().optional(),
    custom_end: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.period_key === "custom") {
      if (!data.custom_start || !isIsoDateString(data.custom_start)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["custom_start"],
          message: "custom_start must be a valid YYYY-MM-DD ISO date",
        });
      }
      if (!data.custom_end || !isIsoDateString(data.custom_end)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["custom_end"],
          message: "custom_end must be a valid YYYY-MM-DD ISO date",
        });
      }
      if (
        data.custom_start &&
        data.custom_end &&
        isIsoDateString(data.custom_start) &&
        isIsoDateString(data.custom_end) &&
        data.custom_start > data.custom_end
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["custom_end"],
          message: "custom_end must be on or after custom_start",
        });
      }
    }
  });

export type TriggerReportRequest = z.infer<typeof triggerReportRequestSchema>;
