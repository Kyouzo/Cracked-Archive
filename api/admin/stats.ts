import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAdmin } from "../_lib/auth.js";
import { requireMethod, withHandler } from "../_lib/http.js";
import { adminClient } from "../_lib/supabase.js";
import { ApiHttpError } from "../_lib/errors.js";

type StatsShape = {
  published: number;
  drafts: number;
  archived: number;
  total_downloads: number;
  downloads_7d: number;
  categories: number;
};

function coerceStats(value: unknown): StatsShape {
  const source = (value ?? {}) as Record<string, unknown>;
  const number = (key: keyof StatsShape): number => {
    const raw = source[key];
    const parsed = typeof raw === "number" ? raw : Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  };
  return {
    published: number("published"),
    drafts: number("drafts"),
    archived: number("archived"),
    total_downloads: number("total_downloads"),
    downloads_7d: number("downloads_7d"),
    categories: number("categories"),
  };
}

export default withHandler(async (req: VercelRequest, res: VercelResponse) => {
  if (!requireMethod(req, res, ["GET"])) return;
  await requireAdmin(req);

  const { data, error } = await adminClient().rpc("admin_stats", {});
  if (error) {
    console.error("[admin] stats failed", error);
    throw new ApiHttpError(500, "Could not load dashboard stats.");
  }

  res.status(200).json(coerceStats(data));
});
