import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/features/auth/login-form";
import { sanitizeNextPath } from "@/lib/auth/schemas";
import { getAuthenticatedUser } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Sign in | Koya Talent Operations",
  description: "Sign in to Koya Talent Operations with a magic link.",
};

export const dynamic = "force-dynamic";

interface LoginPageProps {
  searchParams: Promise<{
    next?: string | string[];
    error?: string | string[];
  }>;
}

function getSingleParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function resolveInitialError(code: string | undefined): string | null {
  if (code === "invalid_link") {
    return "That sign-in link is invalid or has expired. Enter your email to request a fresh magic link.";
  }
  return null;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const resolvedParams = await searchParams;
  const nextPath = sanitizeNextPath(getSingleParam(resolvedParams.next));
  const initialError = resolveInitialError(getSingleParam(resolvedParams.error));

  const user = await getAuthenticatedUser();
  if (user) {
    redirect(nextPath);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f8f9fa] px-4 py-12">
      <div className="w-full max-w-[400px] rounded-2xl border border-[#e5e7eb] bg-[#ffffff] p-7 shadow-xs">
        <div className="mb-6 flex flex-col items-center text-center">
          <div
            className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#111111] text-[16px] font-semibold text-[#ffffff]"
            aria-hidden="true"
          >
            K
          </div>
          <h1 className="font-display text-[22px] leading-tight text-[#111111]">
            Koya Talent Operations
          </h1>
          <p className="mt-1 text-[13.5px] text-[#6b7280]">
            Enter your email to sign in or create an account
          </p>
        </div>

        <LoginForm nextPath={nextPath} initialError={initialError} />
      </div>
    </div>
  );
}
