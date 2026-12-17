import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeNextPath } from "@/lib/auth/schemas";
import { getSupabaseEnv } from "@/lib/env";

const PUBLIC_AUTH_PATHS = new Set(["/login", "/auth/confirm"]);

function copyCookies(from: NextResponse, to: NextResponse): void {
  for (const cookie of from.cookies.getAll()) {
    to.cookies.set(cookie);
  }
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request,
  });

  const { pathname, search } = request.nextUrl;

  // Let /auth/confirm verify invite/email token hashes without pre-gating
  if (pathname === "/auth/confirm") {
    return response;
  }

  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({
          request,
        });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // Always call getUser() to revalidate JWT and refresh cookies if needed
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // /api/export enforces dual auth inside the handler (EXPORT_API_SECRET for n8n archive OR user session)
  if (pathname === "/api/export") {
    return response;
  }

  // Other API routes return 401 JSON when unauthenticated
  if (pathname.startsWith("/api/")) {
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 },
      );
    }
    return response;
  }

  // Authenticated users visiting /login are redirected to their destination
  if (pathname === "/login") {
    if (user) {
      const nextTarget = sanitizeNextPath(request.nextUrl.searchParams.get("next"));
      const redirectUrl = new URL(nextTarget, request.url);
      const redirectResponse = NextResponse.redirect(redirectUrl);
      copyCookies(response, redirectResponse);
      return redirectResponse;
    }
    return response;
  }

  // Protected pages redirect unauthenticated visitors to /login
  if (!user && !PUBLIC_AUTH_PATHS.has(pathname)) {
    const loginUrl = new URL("/login", request.url);
    const requestedPath = `${pathname}${search}`;
    const safeNext = sanitizeNextPath(requestedPath);
    if (safeNext !== "/") {
      loginUrl.searchParams.set("next", safeNext);
    }
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2)$).*)",
  ],
};
