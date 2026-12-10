import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  fileExtension,
  FILE_EXTENSIONS,
  FILE_MIME_TYPES,
  IMAGE_EXTENSIONS,
  IMAGE_MIME_TYPES,
  MAX_FILE_BYTES,
  MAX_IMAGE_BYTES,
  presignInputSchema,
} from "../../src/shared/schemas";
import { requireAdmin } from "../_lib/auth";
import { ApiHttpError } from "../_lib/errors";
import { parseWith, readJsonBody, requireMethod, withHandler } from "../_lib/http";
import { presignUpload } from "../_lib/r2";
import { storageKey } from "../_lib/storage-keys";

/**
 * Mints a direct-to-R2 PUT URL after the server has decided the object's
 * prefix, extension and MIME type. The browser never sees bucket credentials.
 */
export default withHandler(async (req: VercelRequest, res: VercelResponse) => {
  if (!requireMethod(req, res, ["POST"])) return;

  await requireAdmin(req);

  const input = parseWith(presignInputSchema, readJsonBody(req));
  const extension = fileExtension(input.filename);

  if (input.kind === "file") {
    if (!(FILE_EXTENSIONS as readonly string[]).includes(extension)) {
      throw new ApiHttpError(
        400,
        `Unsupported file type. Allowed: ${FILE_EXTENSIONS.join(", ")}.`,
      );
    }
    if (!(FILE_MIME_TYPES as readonly string[]).includes(input.content_type)) {
      throw new ApiHttpError(400, "That file's MIME type is not accepted.");
    }
    if (input.size > MAX_FILE_BYTES) {
      throw new ApiHttpError(400, "Files are limited to 2 GB.");
    }
  } else {
    if (!(IMAGE_EXTENSIONS as readonly string[]).includes(extension)) {
      throw new ApiHttpError(
        400,
        `Unsupported image type. Allowed: ${IMAGE_EXTENSIONS.join(", ")}.`,
      );
    }
    if (!(IMAGE_MIME_TYPES as readonly string[]).includes(input.content_type)) {
      throw new ApiHttpError(400, "That image's MIME type is not accepted.");
    }
    if (input.size > MAX_IMAGE_BYTES) {
      throw new ApiHttpError(400, "Images are limited to 10 MB.");
    }
  }

  const key = storageKey(input.kind, extension);
  const expiresIn = 600;
  const uploadUrl = await presignUpload(key, input.content_type, expiresIn);

  res.status(200).json({
    uploadUrl,
    key,
    expiresIn,
    // Deliberately not the R2 public URL: media is served through /api/media.
    publicUrl: null,
  });
});
