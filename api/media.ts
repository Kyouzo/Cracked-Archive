import type { VercelRequest, VercelResponse } from "@vercel/node";
import { clientIp, queryValue, requireMethod, withHandler } from "./_lib/http.js";
import { ApiHttpError } from "./_lib/errors.js";
import { assertMediaKey } from "./_lib/storage-keys.js";
import { presignMediaUrl } from "./_lib/r2.js";
import { enforceRateLimit } from "./_lib/rate-limit.js";

/**
 * Browser-facing media proxy. Keeps R2 (and R2_PUBLIC_URL) server-only by
 * exchanging a validated bucket key for a short-lived signed URL.
 */
export default withHandler(async (req: VercelRequest, res: VercelResponse) => {
  if (!requireMethod(req, res, ["GET"])) return;

  enforceRateLimit(`media:${clientIp(req)}`, 600, 60_000);

  const key = queryValue(req.query.key);
  if (!key) throw new ApiHttpError(400, "Missing media key.");

  assertMediaKey(key);

  const url = await presignMediaUrl(key, 300);
  res.setHeader("Cache-Control", "public, max-age=240");
  res.redirect(302, url);
});
