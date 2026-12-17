import type { User } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { sanitizeNextPath } from "@/lib/auth/schemas";
import { createSupabaseAuthServerClient } from "@/lib/supabase/server";

/**
 * Validates the active user session with Supabase Auth on the server.
 * Always uses getUser() rather than getSession() so the JWT is verified server-side.
 */
export async function getAuthenticatedUser(): Promise<User | null> {
  const supabase = await createSupabaseAuthServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    // Missing/expired session is an expected unauthenticated state; log unexpected failures only
    if (error.status !== 400 && error.status !== 401 && error.name !== "AuthSessionMissingError") {
      console.error(
        JSON.stringify({
          component: "auth",
          operation: "getAuthenticatedUser",
          error_code: error.code ?? error.name,
          status: error.status ?? null,
          message: error.message,
        }),
      );
    }
    return null;
  }

  return data.user ?? null;
}

/**
 * Enforces authentication inside Server Components and redirects unauthenticated visitors to /login.
 */
export async function requireAuthenticatedUser(
  nextPath?: string,
): Promise<User> {
  const user = await getAuthenticatedUser();
  if (!user) {
    const safeNext = sanitizeNextPath(nextPath);
    const loginUrl =
      safeNext === "/"
        ? "/login"
        : `/login?next=${encodeURIComponent(safeNext)}`;
    redirect(loginUrl);
  }
  return user;
}
