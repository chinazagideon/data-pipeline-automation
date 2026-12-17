"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  magicLinkRequestSchema,
  sanitizeNextPath,
} from "@/lib/auth/schemas";
import { createSupabaseAuthServerClient } from "@/lib/supabase/server";

export interface RequestMagicLinkState {
  status: "idle" | "sent" | "error";
  email: string;
  message?: string;
}

const GENERIC_MAGIC_LINK_SENT_MESSAGE =
  "If your email is invited to Koya Talent Operations, a sign-in link has been sent. Open the link in your email to continue.";

function isInviteOnlyRejection(error: {
  code?: string;
  status?: number;
  message: string;
}): boolean {
  const msg = error.message.toLowerCase();
  return (
    error.code === "otp_disabled" ||
    error.code === "signup_disabled" ||
    msg.includes("signups not allowed") ||
    msg.includes("user not found")
  );
}

function isRateLimitError(error: {
  code?: string;
  status?: number;
  message: string;
}): boolean {
  return (
    error.status === 429 ||
    error.code === "over_email_send_rate_limit" ||
    error.message.toLowerCase().includes("rate limit")
  );
}

async function resolveOriginFromHeaders(): Promise<string | null> {
  const headerList = await headers();
  const originHeader = headerList.get("origin");
  if (originHeader) {
    try {
      return new URL(originHeader).origin;
    } catch {
      // Fall through to host header resolution
    }
  }

  const host = headerList.get("x-forwarded-host") ?? headerList.get("host");
  if (!host) {
    return null;
  }

  const proto =
    headerList.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");

  return `${proto}://${host}`;
}

export async function requestMagicLinkAction(
  _prevState: RequestMagicLinkState,
  formData: FormData,
): Promise<RequestMagicLinkState> {
  const rawEmail = String(formData.get("email") ?? "");
  const rawNext = formData.get("next")
    ? String(formData.get("next"))
    : undefined;

  const parsed = magicLinkRequestSchema.safeParse({
    email: rawEmail,
    next: rawNext,
  });

  if (!parsed.success) {
    return {
      status: "error",
      email: rawEmail.trim(),
      message: parsed.error.issues[0]?.message ?? "Enter a valid email address",
    };
  }

  const { email, next } = parsed.data;
  const safeNext = sanitizeNextPath(next);

  try {
    const origin = await resolveOriginFromHeaders();
    const confirmUrl = origin ? new URL("/auth/confirm", origin) : null;
    if (confirmUrl && safeNext !== "/") {
      confirmUrl.searchParams.set("next", safeNext);
    }

    const supabase = await createSupabaseAuthServerClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: false,
        ...(confirmUrl ? { emailRedirectTo: confirmUrl.toString() } : {}),
      },
    });

    if (error) {
      if (isInviteOnlyRejection(error)) {
        // Avoid enumerating whether an email exists in the invite list
        return {
          status: "sent",
          email,
          message: GENERIC_MAGIC_LINK_SENT_MESSAGE,
        };
      }

      if (isRateLimitError(error)) {
        return {
          status: "error",
          email,
          message:
            "Too many sign-in requests. Please wait a minute before trying again.",
        };
      }

      console.error(
        JSON.stringify({
          component: "auth/actions",
          operation: "requestMagicLinkAction",
          error_code: error.code ?? error.name,
          status: error.status ?? null,
          message: error.message,
        }),
      );

      return {
        status: "error",
        email,
        message: "Unable to send sign-in link right now. Please try again.",
      };
    }

    return {
      status: "sent",
      email,
      message: GENERIC_MAGIC_LINK_SENT_MESSAGE,
    };
  } catch (err) {
    console.error(
      JSON.stringify({
        component: "auth/actions",
        operation: "requestMagicLinkAction",
        error_code: "UNEXPECTED_ERROR",
        message: err instanceof Error ? err.message : String(err),
      }),
    );

    return {
      status: "error",
      email,
      message: "Authentication service is temporarily unavailable.",
    };
  }
}

export async function signOutAction(): Promise<void> {
  try {
    const supabase = await createSupabaseAuthServerClient();
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error(
        JSON.stringify({
          component: "auth/actions",
          operation: "signOutAction",
          error_code: error.code ?? error.name,
          status: error.status ?? null,
          message: error.message,
        }),
      );
    }
  } catch (err) {
    console.error(
      JSON.stringify({
        component: "auth/actions",
        operation: "signOutAction",
        error_code: "UNEXPECTED_ERROR",
        message: err instanceof Error ? err.message : String(err),
      }),
    );
  }

  redirect("/login");
}
