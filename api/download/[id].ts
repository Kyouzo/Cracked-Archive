import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { clientIp, requireMethod, withHandler } from "../_lib/http.js";
import { ApiHttpError } from "../_lib/errors.js";
import { adminClient } from "../_lib/supabase.js";
import { presignDownload } from "../_lib/r2.js";
import { enforceRateLimit } from "../_lib/rate-limit.js";

const idSchema = z.uuid();

type DownloadFileRow = {
  id: string;
  file_key: string;
  file_name: string;
  status: "draft" | "published" | "archived";
};

/**
 * Issues an expiring, attachment-forced download URL for a published release,
 * then records the hit atomically through the SECURITY DEFINER RPC.
 * POST-only so link prefetchers cannot burn download counts.
 */
export default withHandler(async (req: VercelRequest, res: VercelResponse) => {
  if (!requireMethod(req, res, ["POST"])) return;

  enforceRateLimit(`download:${clientIp(req)}`, 12, 60_000);

  const parsed = idSchema.safeParse(req.query.id);
  if (!parsed.success) throw new ApiHttpError(404, "Release not found.");

  const supabase = adminClient();
  const { data, error } = await supabase
    .from("downloads")
    .select("id, file_key, file_name, status")
    .eq("id", parsed.data)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    console.error("[download] lookup failed", error);
    throw new ApiHttpError(500, "Could not prepare the download.");
  }
  if (!data) throw new ApiHttpError(404, "Release not found.");

  const row = data as DownloadFileRow;
  const expiresIn = 120;
  const url = await presignDownload(row.file_key, row.file_name, expiresIn);

  const { error: recordError } = await supabase.rpc("record_download", {
    p_download_id: row.id,
    p_status: "success",
  });
  if (recordError) console.error("[download] record failed", recordError);

  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ url, fileName: row.file_name, expiresIn });
});
