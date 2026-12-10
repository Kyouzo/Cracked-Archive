import type { VercelRequest, VercelResponse } from "@vercel/node";
import { categoryInputSchema } from "../../../src/shared/schemas.js";
import { requireAdmin } from "../../_lib/auth.js";
import { ApiHttpError } from "../../_lib/errors.js";
import { parseWith, readJsonBody, requireMethod, withHandler } from "../../_lib/http.js";
import { adminClient } from "../../_lib/supabase.js";

export default withHandler(async (req: VercelRequest, res: VercelResponse) => {
  if (!requireMethod(req, res, ["POST"])) return;
  await requireAdmin(req);

  const input = parseWith(categoryInputSchema, readJsonBody(req));

  const { error } = await adminClient().from("categories").insert(input);
  if (error) {
    if (error.code === "23505") {
      throw new ApiHttpError(409, "That category slug is already in use.");
    }
    console.error("[admin/categories] insert failed", error);
    throw new ApiHttpError(500, "Could not create the category.");
  }

  res.status(201).json({ ok: true });
});
