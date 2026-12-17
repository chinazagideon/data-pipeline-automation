export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      ai_insights: {
        Row: {
          anomalies: NonNullable<Json>
          executive_summary: string
          generated_at: string
          id: string
          model_name: string | null
          operational_risks: NonNullable<Json>
          recommended_actions: NonNullable<Json>
          run_id: string
          trends: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          anomalies?: NonNullable<Json>
          executive_summary: string
          generated_at?: string
          id?: string
          model_name?: string | null
          operational_risks?: NonNullable<Json>
          recommended_actions?: NonNullable<Json>
          run_id: string
          trends?: NonNullable<Json>
        }
        Update: {
          anomalies?: NonNullable<Json>
          executive_summary?: string
          generated_at?: string
          id?: string
          model_name?: string | null
          operational_risks?: NonNullable<Json>
          recommended_actions?: NonNullable<Json>
          run_id?: string
          trends?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "ai_insights_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: true
            referencedRelation: "dashboard_period_snapshot"
            referencedColumns: ["run_id"]
          },
          {
            foreignKeyName: "ai_insights_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: true
            referencedRelation: "report_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      cleaned_people_ops_records: {
        Row: {
          application_date: string | null
          department: string | null
          exit_date: string | null
          has_data_warning: boolean
          id: string
          offer_accepted_date: string | null
          raw_payload: NonNullable<Json>
          source_record_id: string
          start_date: string | null
          status: string | null
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          application_date?: string | null
          department?: string | null
          exit_date?: string | null
          has_data_warning?: boolean
          id?: string
          offer_accepted_date?: string | null
          raw_payload?: NonNullable<Json>
          source_record_id: string
          start_date?: string | null
          status?: string | null
          synced_at?: string
        }
        Update: {
          application_date?: string | null
          department?: string | null
          exit_date?: string | null
          has_data_warning?: boolean
          id?: string
          offer_accepted_date?: string | null
          raw_payload?: NonNullable<Json>
          source_record_id?: string
          start_date?: string | null
          status?: string | null
          synced_at?: string
        }
        Relationships: []
      }
      cleaned_project_delivery_records: {
        Row: {
          actual_cost: number | null
          budgeted_cost: number | null
          completed_date: string | null
          due_date: string | null
          has_data_warning: boolean
          id: string
          project_name: string | null
          raw_payload: NonNullable<Json>
          source_record_id: string
          start_date: string | null
          status: string | null
          synced_at: string
          team: string | null
        }
        ComputedFields: never
        Insert: {
          actual_cost?: number | null
          budgeted_cost?: number | null
          completed_date?: string | null
          due_date?: string | null
          has_data_warning?: boolean
          id?: string
          project_name?: string | null
          raw_payload?: NonNullable<Json>
          source_record_id: string
          start_date?: string | null
          status?: string | null
          synced_at?: string
          team?: string | null
        }
        Update: {
          actual_cost?: number | null
          budgeted_cost?: number | null
          completed_date?: string | null
          due_date?: string | null
          has_data_warning?: boolean
          id?: string
          project_name?: string | null
          raw_payload?: NonNullable<Json>
          source_record_id?: string
          start_date?: string | null
          status?: string | null
          synced_at?: string
          team?: string | null
        }
        Relationships: []
      }
      cleaned_sales_records: {
        Row: {
          date: string | null
          deal_amount: number | null
          has_data_warning: boolean
          id: string
          lead_source: string | null
          marketing_spend: number | null
          raw_payload: NonNullable<Json>
          source_record_id: string
          status: string | null
          synced_at: string
        }
        ComputedFields: never
        Insert: {
          date?: string | null
          deal_amount?: number | null
          has_data_warning?: boolean
          id?: string
          lead_source?: string | null
          marketing_spend?: number | null
          raw_payload?: NonNullable<Json>
          source_record_id: string
          status?: string | null
          synced_at?: string
        }
        Update: {
          date?: string | null
          deal_amount?: number | null
          has_data_warning?: boolean
          id?: string
          lead_source?: string | null
          marketing_spend?: number | null
          raw_payload?: NonNullable<Json>
          source_record_id?: string
          status?: string | null
          synced_at?: string
        }
        Relationships: []
      }
      data_quality_warnings: {
        Row: {
          created_at: string
          field_name: string | null
          id: string
          message: string
          run_id: string
          source_domain: string
          source_record_id: string | null
          warning_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          field_name?: string | null
          id?: string
          message: string
          run_id: string
          source_domain: string
          source_record_id?: string | null
          warning_type: string
        }
        Update: {
          created_at?: string
          field_name?: string | null
          id?: string
          message?: string
          run_id?: string
          source_domain?: string
          source_record_id?: string | null
          warning_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "data_quality_warnings_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "dashboard_period_snapshot"
            referencedColumns: ["run_id"]
          },
          {
            foreignKeyName: "data_quality_warnings_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "report_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      period_metrics: {
        Row: {
          calculated_at: string
          delivery_active_projects: number
          delivery_average_delay_days: number | null
          delivery_blocked_projects: number
          delivery_budget_variance: number
          delivery_completed_projects: number
          delivery_load_by_team: NonNullable<Json>
          delivery_on_time_completion_rate: number | null
          delivery_over_budget_projects: number
          id: string
          people_active_headcount: number
          people_applications: number
          people_attrition_rate: number | null
          people_exits: number
          people_headcount_by_department: NonNullable<Json>
          people_new_hires: number
          people_offer_acceptance_time_days: number | null
          people_offers_accepted: number
          people_time_to_hire_days: number | null
          run_id: string
          sales_closed_lost_deals: number
          sales_closed_won_deals: number
          sales_cost_per_lead: number | null
          sales_marketing_spend: number
          sales_pipeline_value: number
          sales_revenue_by_lead_source: NonNullable<Json>
          sales_revenue_won: number
          sales_total_leads: number
          sales_win_rate: number | null
        }
        ComputedFields: never
        Insert: {
          calculated_at?: string
          delivery_active_projects?: number
          delivery_average_delay_days?: number | null
          delivery_blocked_projects?: number
          delivery_budget_variance?: number
          delivery_completed_projects?: number
          delivery_load_by_team?: NonNullable<Json>
          delivery_on_time_completion_rate?: number | null
          delivery_over_budget_projects?: number
          id?: string
          people_active_headcount?: number
          people_applications?: number
          people_attrition_rate?: number | null
          people_exits?: number
          people_headcount_by_department?: NonNullable<Json>
          people_new_hires?: number
          people_offer_acceptance_time_days?: number | null
          people_offers_accepted?: number
          people_time_to_hire_days?: number | null
          run_id: string
          sales_closed_lost_deals?: number
          sales_closed_won_deals?: number
          sales_cost_per_lead?: number | null
          sales_marketing_spend?: number
          sales_pipeline_value?: number
          sales_revenue_by_lead_source?: NonNullable<Json>
          sales_revenue_won?: number
          sales_total_leads?: number
          sales_win_rate?: number | null
        }
        Update: {
          calculated_at?: string
          delivery_active_projects?: number
          delivery_average_delay_days?: number | null
          delivery_blocked_projects?: number
          delivery_budget_variance?: number
          delivery_completed_projects?: number
          delivery_load_by_team?: NonNullable<Json>
          delivery_on_time_completion_rate?: number | null
          delivery_over_budget_projects?: number
          id?: string
          people_active_headcount?: number
          people_applications?: number
          people_attrition_rate?: number | null
          people_exits?: number
          people_headcount_by_department?: NonNullable<Json>
          people_new_hires?: number
          people_offer_acceptance_time_days?: number | null
          people_offers_accepted?: number
          people_time_to_hire_days?: number | null
          run_id?: string
          sales_closed_lost_deals?: number
          sales_closed_won_deals?: number
          sales_cost_per_lead?: number | null
          sales_marketing_spend?: number
          sales_pipeline_value?: number
          sales_revenue_by_lead_source?: NonNullable<Json>
          sales_revenue_won?: number
          sales_total_leads?: number
          sales_win_rate?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "period_metrics_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: true
            referencedRelation: "dashboard_period_snapshot"
            referencedColumns: ["run_id"]
          },
          {
            foreignKeyName: "period_metrics_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: true
            referencedRelation: "report_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      report_runs: {
        Row: {
          data_hash: string | null
          executed_at: string
          id: string
          period_end: string
          period_key: string
          period_label: string
          period_start: string
          reference_date: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          data_hash?: string | null
          executed_at?: string
          id?: string
          period_end: string
          period_key: string
          period_label: string
          period_start: string
          reference_date?: string
          status?: string
          updated_at?: string
        }
        Update: {
          data_hash?: string | null
          executed_at?: string
          id?: string
          period_end?: string
          period_key?: string
          period_label?: string
          period_start?: string
          reference_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      workflow_error_logs: {
        Row: {
          error_code: string | null
          error_message: string
          error_stack: string | null
          execution_id: string
          execution_mode: string | null
          execution_url: string | null
          failed_node: string
          http_status: number | null
          id: number
          node_type: string | null
          occurred_at: string
          raw_error_json: NonNullable<Json>
          workflow_id: string
          workflow_name: string | null
        }
        ComputedFields: never
        Insert: {
          error_code?: string | null
          error_message: string
          error_stack?: string | null
          execution_id: string
          execution_mode?: string | null
          execution_url?: string | null
          failed_node: string
          http_status?: number | null
          id?: number
          node_type?: string | null
          occurred_at?: string
          raw_error_json?: NonNullable<Json>
          workflow_id: string
          workflow_name?: string | null
        }
        Update: {
          error_code?: string | null
          error_message?: string
          error_stack?: string | null
          execution_id?: string
          execution_mode?: string | null
          execution_url?: string | null
          failed_node?: string
          http_status?: number | null
          id?: number
          node_type?: string | null
          occurred_at?: string
          raw_error_json?: NonNullable<Json>
          workflow_id?: string
          workflow_name?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      dashboard_period_snapshot: {
        Row: {
          anomalies: Json | null
          data_quality_warnings: Json | null
          delivery_active_projects: number | null
          delivery_average_delay_days: number | null
          delivery_blocked_projects: number | null
          delivery_budget_variance: number | null
          delivery_completed_projects: number | null
          delivery_load_by_team: Json | null
          delivery_on_time_completion_rate: number | null
          delivery_over_budget_projects: number | null
          executed_at: string | null
          executive_summary: string | null
          operational_risks: Json | null
          people_active_headcount: number | null
          people_applications: number | null
          people_attrition_rate: number | null
          people_exits: number | null
          people_headcount_by_department: Json | null
          people_new_hires: number | null
          people_offer_acceptance_time_days: number | null
          people_offers_accepted: number | null
          people_time_to_hire_days: number | null
          period_end: string | null
          period_key: string | null
          period_label: string | null
          period_start: string | null
          recommended_actions: Json | null
          reference_date: string | null
          run_id: string | null
          sales_closed_lost_deals: number | null
          sales_closed_won_deals: number | null
          sales_cost_per_lead: number | null
          sales_marketing_spend: number | null
          sales_pipeline_value: number | null
          sales_revenue_by_lead_source: Json | null
          sales_revenue_won: number | null
          sales_total_leads: number | null
          sales_win_rate: number | null
          trends: Json | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
