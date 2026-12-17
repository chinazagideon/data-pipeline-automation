import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getExportArchiveEnv, getSupabaseEnv } from "@/lib/env";
import type { Database } from "@/lib/supabase/types";

/**
 * Creates a cookie-backed, server-only Supabase client for user authentication.
 * Must be created per request — never share across requests or import from Client Components.
 */
export async function createSupabaseAuthServerClient(): Promise<
  SupabaseClient<Database>
> {
  const { url, anonKey } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Ignored when invoked from a Server Component where headers are read-only;
          // src/middleware.ts handles session cookie refreshes on the response.
        }
      },
    },
  });
}

/**
 * Creates a stateless, server-only Supabase client for dashboard queries.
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
