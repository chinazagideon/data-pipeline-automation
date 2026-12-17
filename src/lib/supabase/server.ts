import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getExportArchiveEnv, getSupabaseEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/types";

/**
 * Creates a stateless, server-only Supabase client.
 * Never import this module from Client Components.
 */
export function createSupabaseServerClient(): SupabaseClient<Database> {
  const { url, anonKey } = getSupabaseEnv();
  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Creates a stateless, server-only Supabase admin client for Storage uploads
 * (used exclusively by authenticated automated export archival).
 */
export function createSupabaseAdminClient(): SupabaseClient<Database> {
  const { url } = getSupabaseEnv();
  const { serviceRoleKey } = getExportArchiveEnv();
  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is required for export archiving to Supabase Storage",
    );
  }
  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
