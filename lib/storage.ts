/**
 * S3-compatible file storage for notice attachments, CMS media and gallery
 * photos (replaces today's PDF-on-website / Google-Drive-link sprawl).
 * Config via env: S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY.
 * The AWS SDK is added in Phase 1; this stub defines the contract so callers
 * (notices, CMS) can be written against it now.
 */

export interface StoredFile {
  key: string;
  url: string;
  contentType: string;
  sizeBytes: number;
}

export async function storePublicFile(
  _input: { filename: string; contentType: string; body: ArrayBuffer },
): Promise<StoredFile> {
  void _input;
  throw new Error(
    "Storage not wired yet — add @aws-sdk/client-s3 and configure S3_* env (lib/storage.ts)",
  );
}

export function publicFileKey(prefix: string, filename: string): string {
  const safe = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `${prefix}/${new Date().toISOString().slice(0, 10)}/${Date.now()}-${safe}`;
}
