import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getR2Config, type R2Config } from "./env.js";
import { ApiHttpError } from "./errors.js";

let cachedClient: S3Client | null = null;
let cachedFingerprint = "";

function r2Client(config: R2Config): S3Client {
  const fingerprint = `${config.accountId}:${config.accessKeyId}`;
  if (!cachedClient || cachedFingerprint !== fingerprint) {
    cachedClient = new S3Client({
      region: "auto",
      endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey,
      },
      // SDK v3.729+ signs an empty-body CRC32 by default, which bakes
      // x-amz-sdk-checksum-algorithm and a placeholder checksum into the URL.
      // A browser PUT never sends the matching header, so R2 rejects it.
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
    });
    cachedFingerprint = fingerprint;
  }
  return cachedClient;
}

function asciiFileName(name: string): string {
  const cleaned = name.replace(/[^\x20-\x7E]/g, "_").replace(/["\\]/g, "_").trim();
  return cleaned || "download";
}

function rfc5987Encode(name: string): string {
  return encodeURIComponent(name).replace(/['()*]/g, (char) =>
    `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

function contentDisposition(fileName: string): string {
  return `attachment; filename="${asciiFileName(fileName)}"; filename*=UTF-8''${rfc5987Encode(fileName)}`;
}

export async function presignUpload(
  key: string,
  contentType: string,
  expiresIn = 600,
): Promise<string> {
  const config = getR2Config();
  return getSignedUrl(
    r2Client(config),
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn },
  );
}

export async function presignDownload(
  key: string,
  fileName: string,
  expiresIn = 120,
): Promise<string> {
  const config = getR2Config();
  return getSignedUrl(
    r2Client(config),
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: key,
      ResponseContentDisposition: contentDisposition(fileName),
      ResponseContentType: "application/octet-stream",
    }),
    { expiresIn },
  );
}

export async function presignMediaUrl(key: string, expiresIn = 300): Promise<string> {
  const config = getR2Config();
  return getSignedUrl(
    r2Client(config),
    new GetObjectCommand({ Bucket: config.bucket, Key: key }),
    { expiresIn },
  );
}

export async function headObjectSize(key: string): Promise<number> {
  const config = getR2Config();
  try {
    const head = await r2Client(config).send(
      new HeadObjectCommand({ Bucket: config.bucket, Key: key }),
    );
    return head.ContentLength ?? 0;
  } catch (error) {
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata
      ?.httpStatusCode;
    if (status === 404) {
      throw new ApiHttpError(400, "An uploaded file is missing from storage. Upload it again.");
    }
    console.error("[r2] head object failed", error);
    throw new ApiHttpError(502, "Storage is unreachable. Try again in a moment.");
  }
}

export async function deleteObject(key: string): Promise<void> {
  const config = getR2Config();
  await r2Client(config).send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
}

export function publicObjectUrl(key: string): string | null {
  try {
    const config = getR2Config();
    if (!config.publicUrl) return null;
    return `${config.publicUrl.replace(/\/+$/, "")}/${key}`;
  } catch {
    return null;
  }
}

export type StorageProbe = {
  ok: boolean;
  bucket: string;
  wrote: boolean;
  deleted: boolean;
  error?: { name: string; status?: number; message: string; code?: string };
};

/** Round-trips a byte through the bucket so a bad token shows its real error. */
export async function probeStorage(): Promise<StorageProbe> {
  const config = getR2Config();
  const key = `_health/${Date.now()}-${Math.random().toString(36).slice(2)}.txt`;
  const client = r2Client(config);
  const result: StorageProbe = { ok: false, bucket: config.bucket, wrote: false, deleted: false };

  try {
    await client.send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        Body: "ok",
        ContentType: "text/plain",
      }),
    );
    result.wrote = true;
  } catch (error) {
    const err = error as {
      name?: string;
      message?: string;
      Code?: string;
      $metadata?: { httpStatusCode?: number };
    };
    result.error = {
      name: err.name ?? "Unknown",
      status: err.$metadata?.httpStatusCode,
      message: err.message ?? String(error),
      code: err.Code,
    };
    return result;
  }

  try {
    await client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }));
    result.deleted = true;
  } catch {
    // A leftover probe object is harmless; the write is what we're testing.
  }

  result.ok = true;
  return result;
}
