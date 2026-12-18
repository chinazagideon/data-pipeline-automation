"use client";

import { useActionState, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Loader2, Mail, RefreshCw } from "lucide-react";
import {
  requestMagicLinkAction,
  type RequestMagicLinkState,
} from "@/app/login/actions";
import { Button } from "@/components/ui/button";

interface LoginFormProps {
  nextPath: string;
  initialError?: string | null;
}

const INITIAL_REQUEST_STATE: RequestMagicLinkState = {
  status: "idle",
  email: "",
};

export function LoginForm({ nextPath, initialError }: LoginFormProps) {
  const [step, setStep] = useState<"email" | "sent">("email");
  const [emailInput, setEmailInput] = useState("");

  const [requestState, requestAction, isRequestPending] = useActionState(
    requestMagicLinkAction,
    INITIAL_REQUEST_STATE,
  );

  useEffect(() => {
    if (requestState.status === "sent" && requestState.email) {
      setEmailInput(requestState.email);
      setStep("sent");
    }
  }, [requestState]);

  if (step === "sent") {
    return (
      <div className="space-y-5">
        <div className="rounded-lg border border-[#e5e7eb] bg-[#f8f9fa] px-4 py-4 text-[13px] leading-relaxed text-[#374151]">
          <div className="mb-2 flex items-center gap-2 font-medium text-[#111111]">
            <CheckCircle2 className="h-4 w-4 text-[#111111]" aria-hidden="true" />
            Check your inbox
          </div>
          <p>{requestState.message}</p>
          <p className="mt-2 font-medium text-[#111111]">{emailInput}</p>
        </div>

        {requestState.status === "error" && requestState.message ? (
          <p
            role="alert"
            className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[13px] text-[#b91c1c]"
          >
            {requestState.message}
          </p>
        ) : null}

        <div className="flex items-center justify-between border-t border-[#f3f4f6] pt-4 text-[13px]">
          <button
            type="button"
            onClick={() => setStep("email")}
            className="inline-flex cursor-pointer items-center gap-1.5 text-[#6b7280] transition-colors hover:text-[#111111]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Use a different email
          </button>

          <form action={requestAction}>
            <input type="hidden" name="email" value={emailInput} />
            <input type="hidden" name="next" value={nextPath} />
            <button
              type="submit"
              disabled={isRequestPending}
              className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-[#111111] transition-opacity hover:opacity-75 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRequestPending ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              {isRequestPending ? "Sending..." : "Resend link"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <form action={requestAction} className="space-y-4">
      <input type="hidden" name="next" value={nextPath} />

      {initialError ? (
        <p
          role="alert"
          className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[13px] text-[#b91c1c]"
        >
          {initialError}
        </p>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="email"
          className="block text-[13px] font-medium text-[#111111]"
        >
          Email address
        </label>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6b7280]"
            aria-hidden="true"
          />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            autoFocus
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="name@company.com"
            className="h-11 w-full rounded-lg border border-[#e5e7eb] bg-[#ffffff] pl-9 pr-3 text-[14px] text-[#111111] placeholder:text-[#9ca3af] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10"
          />
        </div>
      </div>

      {requestState.status === "error" && requestState.message ? (
        <p
          role="alert"
          className="rounded-lg border border-[#fecaca] bg-[#fef2f2] px-3 py-2 text-[13px] text-[#b91c1c]"
        >
          {requestState.message}
        </p>
      ) : null}

      <Button type="submit" disabled={isRequestPending} className="w-full">
        {isRequestPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Sending sign-in link...
          </>
        ) : (
          "Send magic link"
        )}
      </Button>

      <p className="text-center text-[12px] text-[#6b7280]">
        New emails will automatically create an account.
        <br />
        <br/>

        <strong>Mail Delivery Note:</strong><br/>
        *Use @gmail.com email address for predictable delivery.
      </p>
    </form>
  );
}
