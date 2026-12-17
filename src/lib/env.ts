import { z } from "zod";

const supabaseEnvSchema = z.object({
  SUPABASE_URL: z.string().url("SUPABASE_URL must be a valid URL"),
  SUPABASE_ANON_KEY: z.string().min(1, "SUPABASE_ANON_KEY is required"),
});

const n8nEnvSchema = z.object({
  N8N_WEBHOOK_URL: z.string().url("N8N_WEBHOOK_URL must be a valid URL"),
  N8N_WEBHOOK_SECRET: z.string().optional(),
});

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

export function getSupabaseEnv(): { url: string; anonKey: string } {
  const parsed = supabaseEnvSchema.safeParse({
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid Supabase server configuration: ${details}`);
  }

  return {
    url: parsed.data.SUPABASE_URL,
    anonKey: parsed.data.SUPABASE_ANON_KEY,
  };
}

export function getN8nEnv(): { webhookUrl: string; webhookSecret?: string } {
  const parsed = n8nEnvSchema.safeParse({
    N8N_WEBHOOK_URL: process.env.N8N_WEBHOOK_URL,
    N8N_WEBHOOK_SECRET: process.env.N8N_WEBHOOK_SECRET,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid n8n server configuration: ${details}`);
  }

  const trimmedSecret = parsed.data.N8N_WEBHOOK_SECRET?.trim();
  return {
    webhookUrl: parsed.data.N8N_WEBHOOK_URL,
    webhookSecret: trimmedSecret && trimmedSecret.length > 0 ? trimmedSecret : undefined,
  };
}

export function getFallbackReferenceDate(): string | null {
  const raw = process.env.REPORT_REFERENCE_DATE?.trim();
  if (!raw || !isoDateRegex.test(raw)) {
    return null;
  }
  return raw;
}

export interface ExportArchiveEnv {
  apiSecret?: string;
  serviceRoleKey?: string;
  bucket: string;
}

export function getExportArchiveEnv(): ExportArchiveEnv {
  const apiSecret = process.env.EXPORT_API_SECRET?.trim() || undefined;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || undefined;
  const bucket = process.env.SUPABASE_EXPORT_BUCKET?.trim() || "exports";

  return {
    apiSecret,
    serviceRoleKey,
    bucket,
  };
}
