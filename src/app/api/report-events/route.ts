import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getReportRunById } from "@/lib/queries";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const STREAM_TIMEOUT_MS = 120_000;
const KEEPALIVE_INTERVAL_MS = 15_000;

const runIdSchema = z.string().uuid("runId must be a valid UUID");

const TERMINAL_SUCCESS_STATUSES = new Set(["completed", "success", "succeeded"]);
const TERMINAL_FAILURE_STATUSES = new Set([
  "failed",
  "error",
  "cancelled",
  "blocked",
]);

function classifyRunStatus(
  status: string,
): "completed" | "failed" | "running" {
  const normalized = status.trim().toLowerCase();
  if (TERMINAL_SUCCESS_STATUSES.has(normalized)) {
    return "completed";
  }
  if (TERMINAL_FAILURE_STATUSES.has(normalized)) {
    return "failed";
  }
  return "running";
}

function formatSseEvent(event: string, data: Record<string, unknown>): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

export async function GET(request: Request) {
  const traceId = crypto.randomUUID();

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required", traceId },
      { status: 401 },
    );
  }

  const { searchParams } = new URL(request.url);
  const parsedRunId = runIdSchema.safeParse(searchParams.get("runId"));

  if (!parsedRunId.success) {
    return NextResponse.json(
      { error: "Valid runId query parameter is required", traceId },
      { status: 400 },
    );
  }

  const runId = parsedRunId.data;
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const supabase = createSupabaseServerClient();
      const channelName = `report-run-${runId}-${traceId.slice(0, 8)}`;

      let keepaliveTimer: ReturnType<typeof setInterval> | null = null;
      let timeoutTimer: ReturnType<typeof setTimeout> | null = null;

      const sendRaw = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          // Stream already closed by client
          void cleanup();
        }
      };

      const channel = supabase.channel(channelName);

      const cleanup = async () => {
        if (closed) return;
        closed = true;

        if (keepaliveTimer) {
          clearInterval(keepaliveTimer);
          keepaliveTimer = null;
        }
        if (timeoutTimer) {
          clearTimeout(timeoutTimer);
          timeoutTimer = null;
        }

        try {
          await supabase.removeChannel(channel);
        } catch (err) {
          console.error(
            JSON.stringify({
              trace_id: traceId,
              component: "api/report-events",
              operation: "remove_channel",
              run_id: runId,
              message: err instanceof Error ? err.message : String(err),
            }),
          );
        }

        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      const handleRunStatus = (status: string, updatedAt?: string) => {
        const outcome = classifyRunStatus(status);
        if (outcome === "completed" || outcome === "failed") {
          sendRaw(
            formatSseEvent(outcome, {
              runId,
              status,
              updatedAt: updatedAt ?? new Date().toISOString(),
            }),
          );
          void cleanup();
          return true;
        }

        sendRaw(
          formatSseEvent("status", {
            runId,
            status,
            updatedAt: updatedAt ?? new Date().toISOString(),
          }),
        );
        return false;
      };

      request.signal.addEventListener("abort", () => {
        void cleanup();
      });

      keepaliveTimer = setInterval(() => {
        sendRaw(": keepalive\n\n");
      }, KEEPALIVE_INTERVAL_MS);

      timeoutTimer = setTimeout(() => {
        sendRaw(
          formatSseEvent("timeout", {
            runId,
            message: "Timed out waiting for report run to complete",
          }),
        );
        void cleanup();
      }, STREAM_TIMEOUT_MS);

      // 1. Subscribe to Realtime changes on public.report_runs for this runId
      channel
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "report_runs",
            filter: `id=eq.${runId}`,
          },
          (payload) => {
            const nextRow = payload.new as
              | { status?: unknown; updated_at?: unknown }
              | undefined;
            if (nextRow && typeof nextRow.status === "string") {
              handleRunStatus(
                nextRow.status,
                typeof nextRow.updated_at === "string"
                  ? nextRow.updated_at
                  : undefined,
              );
            }
          },
        )
        .subscribe(async (subscriptionStatus) => {
          if (closed) return;

          if (subscriptionStatus === "SUBSCRIBED") {
            sendRaw(
              formatSseEvent("connected", {
                runId,
                traceId,
              }),
            );

            // 2. Check current row state after subscribing to eliminate race conditions
            try {
              const current = await getReportRunById(runId);
              if (current) {
                handleRunStatus(current.status, current.updatedAt);
              }
            } catch (err) {
              console.error(
                JSON.stringify({
                  trace_id: traceId,
                  component: "api/report-events",
                  operation: "initial_status_check",
                  run_id: runId,
                  message: err instanceof Error ? err.message : String(err),
                }),
              );
            }
          } else if (
            subscriptionStatus === "CHANNEL_ERROR" ||
            subscriptionStatus === "TIMED_OUT"
          ) {
            console.error(
              JSON.stringify({
                trace_id: traceId,
                component: "api/report-events",
                operation: "realtime_subscribe",
                run_id: runId,
                error_code: subscriptionStatus,
              }),
            );
            sendRaw(
              formatSseEvent("failed", {
                runId,
                status: "realtime_error",
                message: "Realtime subscription error",
              }),
            );
            void cleanup();
          }
        });
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
