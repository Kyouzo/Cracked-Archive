import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../src/types/database.js";
import type { DownloadInput } from "../../src/shared/schemas.js";
import { MAX_FILE_BYTES } from "../../src/shared/schemas.js";
import { ApiHttpError } from "./errors.js";
import { headObjectSize } from "./r2.js";
import { assertFileKey, assertMediaKey } from "./storage-keys.js";

export type CategorySummary = {
  id: string;
  name: string;
  slug: string;
};

export type DownloadRecord = Database["public"]["Tables"]["downloads"]["Row"];

/** What actually reaches Postgres: upload keys verified, empty links collapsed to null. */
export type DownloadPayload = Omit<DownloadInput, "source_url"> & {
  source_url: string | null;
};

export type DownloadWithCategory = DownloadRecord & {
  category: CategorySummary | null;
};

export function sanitizeSearch(value: string): string {
  return value
    .replace(/[%,()\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function truncateSlug(value: string): string {
  return value.slice(0, 110).replace(/-+$/g, "") || "release";
}

export async function ensureUniqueSlug(
  supabase: SupabaseClient<Database>,
  desired: string,
  excludeId?: string,
): Promise<string> {
  const base = truncateSlug(desired);

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const candidate = attempt === 0 ? base : `${base}-${attempt + 1}`;
    let query = supabase.from("downloads").select("id").eq("slug", candidate).limit(1);
    if (excludeId) query = query.neq("id", excludeId);

    const { data, error } = await query;
    if (error) {
      console.error("[downloads] slug lookup failed", error);
      throw new ApiHttpError(500, "Could not validate the slug.");
    }

    if (!data || data.length === 0) return candidate;
  }

  return `${base}-${Date.now().toString(36)}`;
}

/**
 * Trusts R2, not the browser: verifies every referenced object exists and
 * adopts the real file size from storage. Keys must match the generated shape,
 * which keeps callers from pointing records at arbitrary bucket paths.
 */
export async function verifyUploadKeys(input: DownloadInput): Promise<DownloadPayload> {
  assertFileKey(input.file_key);
  const actualSize = await headObjectSize(input.file_key);

  if (actualSize <= 0) {
    throw new ApiHttpError(400, "The uploaded file is empty. Upload it again.");
  }
  if (actualSize > MAX_FILE_BYTES) {
    throw new ApiHttpError(400, "Files are limited to 2 GB.");
  }

  if (input.thumbnail_key) {
    assertMediaKey(input.thumbnail_key);
    await headObjectSize(input.thumbnail_key);
  }

  for (const screenshot of input.screenshots) {
    assertMediaKey(screenshot);
    await headObjectSize(screenshot);
  }

  return {
    ...input,
    file_size: actualSize,
    source_url: input.source_url === "" ? null : input.source_url,
  };
}
