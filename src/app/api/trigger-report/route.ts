import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/server";
import { getN8nEnv } from "@/lib/env";
import { triggerReportRequestSchema } from "@/lib/schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const N8N_TRIGGER_TIMEOUT_MS = 15_000;

const nullableUuidSchema = z.preprocess(
  (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "string") {
      const trimmed = value.trim();
      if (trimmed === "" || trimmed.toLowerCase() === "null") return null;
      return trimmed;
    }
    return value;
  },
  z.string().uuid().nullable(),
);

const n8nWebhookResponseSchema = z
  .object({
    run_id: nullableUuidSchema.optional(),
    id: nullableUuidSchema.optional(),
    runId: nullableUuidSchema.optional(),
    status: z
      .string()
      .transform((value) => value.trim().toLowerCase())
      .pipe(z.enum(["running", "blocked"])),
    period_label: z.string().nullish(),
  })
  .passthrough();

export async function POST(request: Request) {
  const traceId = crypto.randomUUID();

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required", traceId },
      { status: 401 },
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body", traceId },
      { status: 400 },
    );
  }

  const parsedBody = triggerReportRequestSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return NextResponse.json(
      {
        error: "Invalid report period payload",
        details: parsedBody.error.flatten().fieldErrors,
        traceId,
      },
      { status: 400 },
    );
  }

  let webhookUrl: string;
  let webhookSecret: string | undefined;
  try {
    const env = getN8nEnv();
    webhookUrl = env.webhookUrl;
    webhookSecret = env.webhookSecret;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Missing n8n configuration";
    console.error(
      JSON.stringify({
        trace_id: traceId,
        component: "api/trigger-report",
        operation: "load_env",
        error_code: "CONFIG_ERROR",
        message,
      }),
    );
    return NextResponse.json(
      { error: "Report trigger service is not configured", traceId },
      { status: 503 },
    );
  }

  const payload: Record<string, string> = {
    period_key: parsedBody.data.period_key,
  };
  if (parsedBody.data.period_key === "custom") {
    payload.custom_start = parsedBody.data.custom_start!;
    payload.custom_end = parsedBody.data.custom_end!;
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-trace-id": traceId,
  };
  if (webhookSecret) {
    headers["x-webhook-secret"] = webhookSecret;
  }

  try {
    const upstream = await fetch(webhookUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(N8N_TRIGGER_TIMEOUT_MS),
    });

    const responseText = await upstream.text();

    if (!upstream.ok) {
      console.error(
        JSON.stringify({
          trace_id: traceId,
          component: "api/trigger-report",
          operation: "trigger_n8n",
          error_code: "UPSTREAM_HTTP_ERROR",
          upstream_status: upstream.status,
          period_key: parsedBody.data.period_key,
        }),
      );
      return NextResponse.json(
        {
          error: `Workflow trigger failed with status ${upstream.status}`,
          traceId,
        },
        { status: 502 },
      );
    }

    let parsedJson: unknown = {};
    if (responseText.trim().length > 0) {
      try {
        parsedJson = JSON.parse(responseText);
      } catch {
        parsedJson = {};
      }
    }

    const parsedResponse = n8nWebhookResponseSchema.safeParse(parsedJson);
    if (!parsedResponse.success) {
      console.error(
        JSON.stringify({
          trace_id: traceId,
          component: "api/trigger-report",
          operation: "parse_n8n_response",
          error_code: "INVALID_N8N_RESPONSE",
          period_key: parsedBody.data.period_key,
          details: parsedResponse.error.flatten().fieldErrors,
        }),
      );
      return NextResponse.json(
        {
          error: "Workflow returned an unexpected response",
          traceId,
        },
        { status: 502 },
      );
    }

    const { status, period_label } = parsedResponse.data;
    const periodLabel = period_label?.trim() || null;
    const runId =
      parsedResponse.data.run_id ??
      parsedResponse.data.runId ??
      parsedResponse.data.id ??
      null;

    if (status === "blocked") {
      return NextResponse.json(
        {
          runId,
          periodKey: parsedBody.data.period_key,
          periodLabel,
          status: "blocked",
          traceId,
        },
        { status: 200 },
      );
    }

    if (!runId) {
      console.error(
        JSON.stringify({
          trace_id: traceId,
          component: "api/trigger-report",
          operation: "parse_n8n_response",
          error_code: "MISSING_RUN_ID",
          period_key: parsedBody.data.period_key,
        }),
      );
      return NextResponse.json(
        {
          error: "Workflow accepted the request but did not return a valid run_id",
          traceId,
        },
        { status: 502 },
      );
    }

    return NextResponse.json(
      {
        runId,
        periodKey: parsedBody.data.period_key,
        periodLabel,
        status: "running",
        traceId,
      },
      { status: 202 },
    );
  } catch (err) {
    const isTimeout =
      err instanceof DOMException && err.name === "TimeoutError";
    console.error(
      JSON.stringify({
        trace_id: traceId,
        component: "api/trigger-report",
        operation: "trigger_n8n",
        error_code: isTimeout ? "UPSTREAM_TIMEOUT" : "UPSTREAM_NETWORK_ERROR",
        message: err instanceof Error ? err.message : String(err),
      }),
    );
    return NextResponse.json(
      {
        error: isTimeout
          ? "Timed out waiting for workflow webhook response"
          : "Failed to reach workflow webhook",
        traceId,
      },
      { status: isTimeout ? 504 : 502 },
    );
  }
}
