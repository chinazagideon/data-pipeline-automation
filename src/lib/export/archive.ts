import { getExportArchiveEnv } from "@/lib/env";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { ExportArtifact } from "@/lib/export/types";

const DEFAULT_SIGNED_URL_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface ArchivedExportResult {
  bucket: string;
  path: string;
  signedUrl: string;
  expiresInSeconds: number;
}

function sanitizePathSegment(value: string): string {
  return value.replace(/[^a-zA-Z0-9._-]/g, "_");
}

/**
 * Idempotently archives a generated export artifact to Supabase Storage
 * under `<periodKey>/<runId>/<filename>` and returns a signed download URL.
 */
export async function archiveExportArtifact(
  artifact: ExportArtifact,
  context: { periodKey: string; runId: string },
  expiresInSeconds: number = DEFAULT_SIGNED_URL_TTL_SECONDS,
): Promise<ArchivedExportResult> {
  const { bucket } = getExportArchiveEnv();
  const supabase = createSupabaseAdminClient();

  const objectPath = [
    sanitizePathSegment(context.periodKey),
    sanitizePathSegment(context.runId),
    sanitizePathSegment(artifact.filename),
  ].join("/");

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(objectPath, artifact.buffer, {
      contentType: artifact.contentType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(
      `Failed to archive export to Supabase Storage (${bucket}/${objectPath}): ${uploadError.message}`,
    );
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from(bucket)
    .createSignedUrl(objectPath, expiresInSeconds);

  if (signedError || !signedData?.signedUrl) {
    throw new Error(
      `Export archived to ${bucket}/${objectPath}, but failed to create signed URL: ${signedError?.message ?? "missing URL"}`,
    );
  }

  return {
    bucket,
    path: objectPath,
    signedUrl: signedData.signedUrl,
    expiresInSeconds,
  };
}
