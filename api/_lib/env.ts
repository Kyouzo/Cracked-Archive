import { ApiHttpError } from "./errors.js";

type SupabaseConfig = {
  url: string;
  serviceRoleKey: string;
};

export type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
};

export function getSupabaseConfig(): SupabaseConfig {
  // SUPABASE_URL / SUPABASE_SECRET_KEY are the names the Vercel Supabase
  // integration adds; the VITE_ and legacy service-role names are fallbacks
  // for local .env.local setups.
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim() ||
    "";
  const serviceRoleKey =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    "";

  if (!url || !serviceRoleKey) {
    throw new ApiHttpError(500, "The server is missing its Supabase credentials.");
  }

  return { url, serviceRoleKey };
}

export function getR2Config(): R2Config {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || "";
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || "";
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || "";
  const bucket = process.env.R2_BUCKET_NAME?.trim() || "";
  const publicUrl = process.env.R2_PUBLIC_URL?.trim() || "";

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new ApiHttpError(503, "File storage is not configured on the server.");
  }

  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}
