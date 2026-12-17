import { NextResponse, type NextRequest } from "next/server";
import { emailConfirmQuerySchema, sanitizeNextPath } from "@/lib/auth/schemas";
import { createSupabaseAuthServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Completes Supabase Magic Link and Invite email callbacks.
 * Supports both PKCE (?code=...) from default Supabase templates and
 * token-hash links (?token_hash=...&type=...) from custom/invite templates.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next") ?? undefined;

  const parsed = emailConfirmQuerySchema.safeParse(
    code
      ? { code, next }
      : { token_hash: tokenHash ?? "", type: type ?? "", next },
  );

  if (!parsed.success) {
    return NextResponse.redirect(
      new URL("/login?error=invalid_link", request.url),
    );
  }

  const safeNext = sanitizeNextPath(parsed.data.next);

  try {
    const supabase = await createSupabaseAuthServerClient();
    const { error } =
      "code" in parsed.data
        ? await supabase.auth.exchangeCodeForSession(parsed.data.code)
        : await supabase.auth.verifyOtp({
            type: parsed.data.type,
            token_hash: parsed.data.token_hash,
          });

    if (error) {
      return NextResponse.redirect(
        new URL("/login?error=invalid_link", request.url),
      );
    }
  } catch (err) {
    console.error(
      JSON.stringify({
        component: "auth/confirm",
        operation: "confirmMagicLink",
        error_code: "UNEXPECTED_ERROR",
        message: err instanceof Error ? err.message : String(err),
      }),
    );
    return NextResponse.redirect(
      new URL("/login?error=invalid_link", request.url),
    );
  }

  return NextResponse.redirect(new URL(safeNext, request.url));
}
