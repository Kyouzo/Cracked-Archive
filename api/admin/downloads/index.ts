import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import {
  downloadInputSchema,
  slugify,
} from "../../../src/shared/schemas.js";
import { requireAdmin } from "../../_lib/auth.js";
import {
  ensureUniqueSlug,
  sanitizeSearch,
  verifyUploadKeys,
  type DownloadWithCategory,
} from "../../_lib/downloads.js";
import {
  ADMIN_PAGE_SIZE,
  readDownloadQuery,
} from "../../_lib/downloads-query.js";
import { ApiHttpError } from "../../_lib/errors.js";
import { parseWith, readJsonBody, requireMethod, withHandler } from "../../_lib/http.js";
import { adminClient } from "../../_lib/supabase.js";

const DOWNLOAD_SELECT = "*, category:categories(id,name,slug)";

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

export default withHandler(async (req: VercelRequest, res: VercelResponse) => {
  if (!requireMethod(req, res, ["GET", "POST"])) return;
  await requireAdmin(req);

  const supabase = adminClient();

  if (req.method === "GET") {
    const query = readDownloadQuery(req);

    if (query.category && !z.uuid().safeParse(query.category).success) {
      res.status(200).json({
        downloads: [],
        total: 0,
        page: query.page,
        pageSize: ADMIN_PAGE_SIZE,
      });
      return;
    }

    let builder = supabase
      .from("downloads")
      .select(DOWNLOAD_SELECT, { count: "exact" });

    if (query.status !== "all") builder = builder.eq("status", query.status);
    if (query.category) builder = builder.eq("category_id", query.category);

    const search = sanitizeSearch(query.q);
    if (search) {
      builder = builder.or(`title.ilike.%${search}%,game_name.ilike.%${search}%`);
    }

    const from = (query.page - 1) * ADMIN_PAGE_SIZE;
    const { data, error, count } = await builder
      .order("updated_at", { ascending: false })
      .range(from, from + ADMIN_PAGE_SIZE - 1);

    if (error) {
      console.error("[admin/downloads] list failed", error);
      throw new ApiHttpError(500, "Could not load releases.");
    }

    res.status(200).json({
      downloads: (data ?? []) as unknown as DownloadWithCategory[],
      total: count ?? 0,
      page: query.page,
      pageSize: ADMIN_PAGE_SIZE,
    });
    return;
  }

  const input = parseWith(downloadInputSchema, readJsonBody(req));
  const baseSlug = input.slug || slugify(input.title) || "release";
  const slug = await ensureUniqueSlug(supabase, baseSlug);
  const payload = await verifyUploadKeys({ ...input, slug });

  const { data, error } = await supabase
    .from("downloads")
    .insert(payload)
    .select(DOWNLOAD_SELECT)
    .single();

  if (error) throwDbError(error, "insert failed");

  res.status(201).json({ download: data as unknown as DownloadWithCategory });
});
