## Table `report_runs`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `period_key` | `text` |  |
| `period_label` | `text` |  |
| `period_start` | `date` |  |
| `period_end` | `date` |  |
| `reference_date` | `date` |  |
| `status` | `text` |  |
| `executed_at` | `timestamptz` |  |
| `updated_at` | `timestamptz` |  |
| `data_hash` | `varchar` |  Nullable |

## Table `cleaned_sales_records`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `source_record_id` | `text` |  Unique |
| `lead_source` | `text` |  Nullable |
| `status` | `text` |  Nullable |
| `deal_amount` | `numeric` |  Nullable |
| `marketing_spend` | `numeric` |  Nullable |
| `date` | `date` |  Nullable |
| `has_data_warning` | `bool` |  |
| `raw_payload` | `jsonb` |  |
| `synced_at` | `timestamptz` |  |

## Table `cleaned_project_delivery_records`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `source_record_id` | `text` |  Unique |
| `project_name` | `text` |  Nullable |
| `team` | `text` |  Nullable |
| `status` | `text` |  Nullable |
| `start_date` | `date` |  Nullable |
| `due_date` | `date` |  Nullable |
| `completed_date` | `date` |  Nullable |
| `budgeted_cost` | `numeric` |  Nullable |
| `actual_cost` | `numeric` |  Nullable |
| `has_data_warning` | `bool` |  |
| `raw_payload` | `jsonb` |  |
| `synced_at` | `timestamptz` |  |

## Table `cleaned_people_ops_records`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `source_record_id` | `text` |  Unique |
| `department` | `text` |  Nullable |
| `status` | `text` |  Nullable |
| `application_date` | `date` |  Nullable |
| `offer_accepted_date` | `date` |  Nullable |
| `start_date` | `date` |  Nullable |
| `exit_date` | `date` |  Nullable |
| `has_data_warning` | `bool` |  |
| `raw_payload` | `jsonb` |  |
| `synced_at` | `timestamptz` |  |

## Table `period_metrics`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `run_id` | `uuid` |  Unique |
| `sales_total_leads` | `int4` |  |
| `sales_closed_won_deals` | `int4` |  |
| `sales_closed_lost_deals` | `int4` |  |
| `sales_pipeline_value` | `numeric` |  |
| `sales_revenue_won` | `numeric` |  |
| `sales_win_rate` | `numeric` |  Nullable |
| `sales_marketing_spend` | `numeric` |  |
| `sales_cost_per_lead` | `numeric` |  Nullable |
| `sales_revenue_by_lead_source` | `jsonb` |  |
| `delivery_active_projects` | `int4` |  |
| `delivery_completed_projects` | `int4` |  |
| `delivery_blocked_projects` | `int4` |  |
| `delivery_on_time_completion_rate` | `numeric` |  Nullable |
| `delivery_average_delay_days` | `numeric` |  Nullable |
| `delivery_budget_variance` | `numeric` |  |
| `delivery_over_budget_projects` | `int4` |  |
| `delivery_load_by_team` | `jsonb` |  |
| `people_applications` | `int4` |  |
| `people_offers_accepted` | `int4` |  |
| `people_new_hires` | `int4` |  |
| `people_exits` | `int4` |  |
| `people_active_headcount` | `int4` |  |
| `people_time_to_hire_days` | `numeric` |  Nullable |
| `people_offer_acceptance_time_days` | `numeric` |  Nullable |
| `people_attrition_rate` | `numeric` |  Nullable |
| `people_headcount_by_department` | `jsonb` |  |
| `calculated_at` | `timestamptz` |  |

## Table `data_quality_warnings`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `run_id` | `uuid` |  |
| `source_domain` | `text` |  |
| `warning_type` | `text` |  |
| `source_record_id` | `text` |  Nullable |
| `field_name` | `text` |  Nullable |
| `message` | `text` |  |
| `created_at` | `timestamptz` |  |

## Table `ai_insights`

### Columns

| Name | Type | Constraints |
|------|------|-------------|
| `id` | `uuid` | Primary |
| `run_id` | `uuid` |  Unique |
| `executive_summary` | `text` |  |
| `trends` | `jsonb` |  |
| `anomalies` | `jsonb` |  |
| `operational_risks` | `jsonb` |  |
| `recommended_actions` | `jsonb` |  |
| `model_name` | `text` |  Nullable |
| `generated_at` | `timestamptz` |  |

## RLS Policies

### `period_metrics`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Allow dashboard read on period_metrics` | SELECT | public | PERMISSIVE | `true` | — |

### `data_quality_warnings`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Allow dashboard read on data_quality_warnings` | SELECT | public | PERMISSIVE | `true` | — |

### `ai_insights`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Allow dashboard read on ai_insights` | SELECT | public | PERMISSIVE | `true` | — |

### `report_runs`

| Policy | Command | Roles | Action | USING | WITH CHECK |
|--------|---------|-------|--------|-------|------------|
| `Allow dashboard read on report_runs` | SELECT | public | PERMISSIVE | `true` | — |

