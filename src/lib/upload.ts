import { uploadToR2 } from "@/lib/api";
import { requestPresignedUpload } from "@/lib/queries";
import {
  fileExtension,
  FILE_EXTENSIONS,
  IMAGE_EXTENSIONS,
  MAX_FILE_BYTES,
  MAX_IMAGE_BYTES,
} from "@/shared/schemas";

type UploadKind = "file" | "image";

const EXTENSION_MIME: Record<string, string> = {
  zip: "application/zip",
  rar: "application/vnd.rar",
  "7z": "application/x-7z-compressed",
  exe: "application/x-msdownload",
  dll: "application/octet-stream",
  apk: "application/vnd.android.package-archive",
  ipa: "application/octet-stream",
  dmg: "application/x-apple-diskimage",
  pkg: "application/vnd.apple.installer+xml",
  msi: "application/x-msi",
  pak: "application/octet-stream",
  vpk: "application/octet-stream",
  bin: "application/octet-stream",
  jar: "application/java-archive",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

function resolveContentType(file: File, extension: string): string {
  return EXTENSION_MIME[extension] ?? (file.type || "application/octet-stream");
}

/**
 * Validates locally, asks the server for a scoped PUT URL, then pushes the
 * bytes straight to R2. The server re-verifies the object when the record saves.
 */
export async function uploadAsset(
  file: File,
  kind: UploadKind,
  onProgress?: (percent: number) => void,
): Promise<{ key: string; size: number }> {
  const extension = fileExtension(file.name);
  const allowed: readonly string[] =
    kind === "file" ? FILE_EXTENSIONS : IMAGE_EXTENSIONS;

  if (!allowed.includes(extension)) {
    throw new Error(
      kind === "file"
        ? `Unsupported file type. Allowed: ${FILE_EXTENSIONS.join(", ")}.`
        : `Unsupported image type. Allowed: ${IMAGE_EXTENSIONS.join(", ")}.`,
    );
  }

  const limit = kind === "file" ? MAX_FILE_BYTES : MAX_IMAGE_BYTES;
  if (file.size <= 0) throw new Error("That file is empty.");
  if (file.size > limit) {
    throw new Error(kind === "file" ? "Files are limited to 2 GB." : "Images are limited to 10 MB.");
  }

  const contentType = resolveContentType(file, extension);

  const presign = await requestPresignedUpload({
    kind,
    filename: file.name,
    content_type: contentType,
    size: file.size,
  });

  await uploadToR2(presign.uploadUrl, file, contentType, onProgress);
  return { key: presign.key, size: file.size };
}
