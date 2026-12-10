import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAdmin } from "../_lib/auth.js";
import { requireMethod, withHandler } from "../_lib/http.js";
import { probeStorage } from "../_lib/r2.js";
import { getR2Config } from "../_lib/env.js";

/**
 * Writes and deletes one small object so a bad R2 token surfaces its real
 * error (AccessDenied, SignatureDoesNotMatch, NoSuchBucket) instead of the
 * browser's opaque CORS message.
 */
export default withHandler(async (req: VercelRequest, res: VercelResponse) => {
  if (!requireMethod(req, res, ["GET"])) return;
  await requireAdmin(req);

  const config = getR2Config();
  const probe = await probeStorage();

  res.status(probe.ok ? 200 : 502).json({
    ...probe,
    endpoint: `https://${config.accountId}.r2.cloudflarestorage.com`,
    accessKeyId: `${config.accessKeyId.slice(0, 4)}…${config.accessKeyId.slice(-4)}`,
    accessKeyLength: config.accessKeyId.length,
    secretKeyLength: config.secretAccessKey.length,
  });
});
