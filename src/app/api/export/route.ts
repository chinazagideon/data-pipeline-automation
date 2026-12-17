import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth/server";
import {
  isIsoDateString,
  parseDashboardPeriodParams,
} from "@/lib/dates";
import { getExportArchiveEnv } from "@/lib/env";
import { archiveExportArtifact } from "@/lib/export/archive";
import {
  EXPORT_FORMATS,
  generateDashboardExport,
} from "@/lib/export";
import {
  getDashboardSnapshot,
  getDashboardSnapshotByRunId,
  getLatestReferenceDate,
} from "@/lib/queries";
import type { DashboardSnapshot } from "@/types/dashboard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const exportQuerySchema = z
  .object({
    format: z.enum(EXPORT_FORMATS),
    runId: z.string().uuid().optional(),
    period: z.enum(["last_30_days", "last_90_days", "ytd", "custom"]).optional(),
    start: z.string().optional(),
    end: z.string().optional(),
    archive: z.enum(["true", "false", "1", "0"]).optional(),
    response: z.enum(["binary", "json"]).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.runId && data.period === "custom") {
      if (!data.start || !isIsoDateString(data.start)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["start"],
          message: "start must be a valid YYYY-MM-DD ISO date for custom period",
        });
      }
      if (!data.end || !isIsoDateString(data.end)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["end"],
          message: "end must be a valid YYYY-MM-DD ISO date for custom period",
        });
      }
      if (
        data.start &&
        data.end &&
        isIsoDateString(data.start) &&
        isIsoDateString(data.end) &&
        data.start > data.end
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["end"],
          message: "end must be on or after start",
        });
      }
    }
  });

function secretsMatch(expected: string, provided: string): boolean {
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, providedBuf);
}

export async function GET(request: Request) {
  const traceId = crypto.randomUUID();
  const { searchParams } = new URL(request.url);

  const parsed = exportQuerySchema.safeParse({
    format: searchParams.get("format") ?? undefined,
    runId: searchParams.get("runId") ?? undefined,
    period: searchParams.get("period") ?? undefined,
    start: searchParams.get("start") ?? undefined,
    end: searchParams.get("end") ?? undefined,
    archive: searchParams.get("archive") ?? undefined,
    response: searchParams.get("response") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid export query parameters",
        details: parsed.error.flatten().fieldErrors,
        traceId,
      },
      { status: 400 },
    );
  }

  const query = parsed.data;
  const shouldArchive = query.archive === "true" || query.archive === "1";

  // Authenticate privileged archive requests (n8n secret) or interactive downloads (user session)
  if (shouldArchive) {
    const { apiSecret } = getExportArchiveEnv();
    if (!apiSecret) {
      return NextResponse.json(
        {
          error: "Export archiving is not configured on this server",
          traceId,
        },
        { status: 503 },
      );
    }

    const providedKey = request.headers.get("x-export-api-key")?.trim() ?? "";
    if (!providedKey || !secretsMatch(apiSecret, providedKey)) {
      return NextResponse.json(
        { error: "Unauthorized export archive request", traceId },
        { status: 401 },
      );
    }
  } else {
    const user = await getAuthenticatedUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required", traceId },
        { status: 401 },
      );
    }
  }

  let snapshot: DashboardSnapshot | null = null;
  const isPinnedRun = Boolean(query.runId);

  try {
    if (query.runId) {
      const result = await getDashboardSnapshotByRunId(query.runId);
      if (!result.run) {
        return NextResponse.json(
          { error: "Report run not found", traceId },
          { status: 404 },
        );
      }
      if (!result.snapshot) {
        return NextResponse.json(
          {
            error: "Report run is not completed yet",
            status: result.run.status,
            traceId,
          },
          { status: 409 },
        );
      }
      snapshot = result.snapshot;
    } else {
      const referenceDate = await getLatestReferenceDate();
      const selectedPeriod = parseDashboardPeriodParams(
        {
          period: query.period,
          start: query.start,
          end: query.end,
        },
        referenceDate,
      );
      snapshot = await getDashboardSnapshot(selectedPeriod);
      if (!snapshot.run) {
        return NextResponse.json(
          {
            error: "No completed report snapshot found for the selected period",
            traceId,
          },
          { status: 404 },
        );
      }
    }
  } catch (err) {
    console.error(
      JSON.stringify({
        trace_id: traceId,
        component: "api/export",
        operation: "load_snapshot",
        format: query.format,
        run_id: query.runId ?? null,
        error_code: "SNAPSHOT_LOAD_ERROR",
        message: err instanceof Error ? err.message : String(err),
      }),
    );
    return NextResponse.json(
      { error: "Failed to load dashboard snapshot for export", traceId },
      { status: 500 },
    );
  }

  const hasMetrics =
    snapshot.sales !== null ||
    snapshot.delivery !== null ||
    snapshot.peopleOps !== null;

  if (!snapshot.run || !hasMetrics) {
    return NextResponse.json(
      {
        error: "Completed report run has no computed metrics available to export",
        traceId,
      },
      { status: 404 },
    );
  }

  try {
    const artifact = await generateDashboardExport(snapshot, query.format);

    let archived:
      | {
          bucket: string;
          path: string;
          signedUrl: string;
          expiresInSeconds: number;
        }
      | undefined;

    if (shouldArchive) {
      archived = await archiveExportArtifact(artifact, {
        periodKey: snapshot.run.periodKey,
        runId: snapshot.run.id,
      });

      if (query.response === "json") {
        return NextResponse.json(
          {
            runId: snapshot.run.id,
            periodKey: snapshot.run.periodKey,
            format: artifact.format,
            filename: artifact.filename,
            contentType: artifact.contentType,
            byteLength: artifact.buffer.byteLength,
            archive: archived,
            traceId,
          },
          { status: 200 },
        );
      }
    }

    const headers: Record<string, string> = {
      "Content-Type": artifact.contentType,
      "Content-Disposition": `attachment; filename="${artifact.filename}"`,
      "Content-Length": String(artifact.buffer.byteLength),
      "X-Content-Type-Options": "nosniff",
      "X-Report-Run-Id": snapshot.run.id,
      "X-Trace-Id": traceId,
      "Cache-Control": isPinnedRun
        ? "private, max-age=3600, immutable"
        : "no-store",
    };

    if (archived) {
      headers["X-Export-Archive-Bucket"] = archived.bucket;
      headers["X-Export-Archive-Path"] = archived.path;
      headers["X-Export-Signed-Url"] = archived.signedUrl;
    }

    return new Response(Buffer.from(artifact.buffer), {
      status: 200,
      headers,
    });
  } catch (err) {
    console.error(
      JSON.stringify({
        trace_id: traceId,
        component: "api/export",
        operation: shouldArchive ? "generate_and_archive" : "generate_export",
        format: query.format,
        run_id: snapshot.run.id,
        error_code: "EXPORT_GENERATION_ERROR",
        message: err instanceof Error ? err.message : String(err),
      }),
    );
    return NextResponse.json(
      { error: "Failed to generate dashboard export", traceId },
      { status: 500 },
    );
  }
}
