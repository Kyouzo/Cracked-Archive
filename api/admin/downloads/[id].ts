import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import {
  downloadInputSchema,
  slugify,
} from "../../../src/shared/schemas.js";
import { requireAdmin } from "../../_lib/auth.js";
import {
  ensureUniqueSlug,
  verifyUploadKeys,
  type DownloadRecord,
  type DownloadWithCategory,
} from "../../_lib/downloads.js";
import { ApiHttpError } from "../../_lib/errors.js";
import { parseWith, readJsonBody, requireMethod, withHandler } from "../../_lib/http.js";
import { deleteObject } from "../../_lib/r2.js";
import { adminClient } from "../../_lib/supabase.js";

const DOWNLOAD_SELECT = "*, category:categories(id,name,slug)";
const idSchema = z.uuid();

function throwDbError(error: { code?: string; message: string }, context: string): never {
  if (error.code === "23505") {
    throw new ApiHttpError(409, "That slug is already in use. Choose another one.");
  }
  if (error.code === "23503") {
    throw new ApiHttpError(400, "The selected category no longer exists.");
  }
  console.error(`[admin/downloads] ${context}`, error);
  throw new ApiHttpError(500, "Could not save the release.");
}

function objectKeys(row: Pick<DownloadRecord, "file_key" | "thumbnail_key" | "screenshots">) {
  const keys = [row.file_key];
  if (row.thumbnail_key) keys.push(row.thumbnail_key);
  keys.push(...row.screenshots);
  return keys.filter(Boolean);
}

async function cleanupRemovedObjects(
  previous: DownloadRecord,
  next: Pick<DownloadRecord, "file_key" | "thumbnail_key" | "screenshots">,
): Promise<void> {
  const keep = new Set(objectKeys(next));
  const removed = [...new Set(objectKeys(previous))].filter((key) => !keep.has(key));

  await Promise.allSettled(
    removed.map((key) =>
      deleteObject(key).catch((error) => {
        console.error("[admin/downloads] object cleanup failed", key, error);
      }),
    ),
  );
}

export default withHandler(async (req: VercelRequest, res: VercelResponse) => {
  if (!requireMethod(req, res, ["GET", "PATCH", "DELETE"])) return;
  await requireAdmin(req);

  const parsed = idSchema.safeParse(req.query.id);
  if (!parsed.success) throw new ApiHttpError(404, "Release not found.");
  const id = parsed.data;

  const supabase = adminClient();
  const { data: existing, error: existingError } = await supabase
    .from("downloads")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (existingError) {
    console.error("[admin/downloads] lookup failed", existingError);
    throw new ApiHttpError(500, "Could not load the release.");
  }
  if (!existing) throw new ApiHttpError(404, "Release not found.");

  if (req.method === "GET") {
    const { data, error } = await supabase
      .from("downloads")
      .select(DOWNLOAD_SELECT)
      .eq("id", id)
      .single();

    if (error || !data) {
      console.error("[admin/downloads] detail failed", error);
      throw new ApiHttpError(500, "Could not load the release.");
    }

    res.status(200).json({ download: data as unknown as DownloadWithCategory });
    return;
  }

  if (req.method === "DELETE") {
    const { error } = await supabase.from("downloads").delete().eq("id", id);
    if (error) {
      console.error("[admin/downloads] delete failed", error);
      throw new ApiHttpError(500, "Could not delete the release.");
    }

    await Promise.allSettled(
      [...new Set(objectKeys(existing))].map((key) =>
        deleteObject(key).catch((error) => {
          console.error("[admin/downloads] object cleanup failed", key, error);
        }),
      ),
    );

    res.status(200).json({ ok: true });
    return;
  }

  const input = parseWith(downloadInputSchema, readJsonBody(req));
  const baseSlug = input.slug || slugify(input.title) || "release";
  const slug = await ensureUniqueSlug(supabase, baseSlug, id);
  const payload = await verifyUploadKeys({ ...input, slug });

  const { data, error } = await supabase
    .from("downloads")
    .update(payload)
    .eq("id", id)
    .select(DOWNLOAD_SELECT)
    .single();

  if (error) throwDbError(error, "update failed");

  await cleanupRemovedObjects(existing, data as unknown as DownloadRecord);

  res.status(200).json({ download: data as unknown as DownloadWithCategory });
});
