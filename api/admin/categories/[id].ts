import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { categoryInputSchema } from "../../../src/shared/schemas";
import { requireAdmin } from "../../_lib/auth";
import { ApiHttpError } from "../../_lib/errors";
import { parseWith, readJsonBody, requireMethod, withHandler } from "../../_lib/http";
import { adminClient } from "../../_lib/supabase";

const idSchema = z.uuid();

export default withHandler(async (req: VercelRequest, res: VercelResponse) => {
  if (!requireMethod(req, res, ["PATCH", "DELETE"])) return;
  await requireAdmin(req);

  const parsed = idSchema.safeParse(req.query.id);
  if (!parsed.success) throw new ApiHttpError(404, "Category not found.");
  const id = parsed.data;
  const supabase = adminClient();

  if (req.method === "DELETE") {
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) {
      if (error.code === "23503") {
        throw new ApiHttpError(
          409,
          "This category still has releases. Move or delete them first.",
        );
      }
      console.error("[admin/categories] delete failed", error);
      throw new ApiHttpError(500, "Could not delete the category.");
    }
    res.status(200).json({ ok: true });
    return;
  }

  const input = parseWith(categoryInputSchema, readJsonBody(req));
  const { error } = await supabase.from("categories").update(input).eq("id", id);

  if (error) {
    if (error.code === "23505") {
      throw new ApiHttpError(409, "That category slug is already in use.");
    }
    console.error("[admin/categories] update failed", error);
    throw new ApiHttpError(500, "Could not update the category.");
  }

  res.status(200).json({ ok: true });
});
