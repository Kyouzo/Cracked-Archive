import { randomUUID } from "node:crypto";
import { ApiHttpError } from "./errors.js";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const FILE_KEY = new RegExp(`^files/\\d{4}-\\d{2}-\\d{2}/${UUID}\\.[a-z0-9]{1,10}$`);
const MEDIA_KEY = new RegExp(`^media/\\d{4}-\\d{2}-\\d{2}/${UUID}\\.(?:png|jpe?g|webp|gif|avif)$`);

export function storageKey(kind: "file" | "image", extension: string): string {
  const day = new Date().toISOString().slice(0, 10);
  const prefix = kind === "file" ? "files" : "media";
  return `${prefix}/${day}/${randomUUID()}.${extension}`;
}

export function assertFileKey(key: string): void {
  if (!FILE_KEY.test(key)) {
    throw new ApiHttpError(400, "The file reference is invalid. Upload the file again.");
  }
}

export function assertMediaKey(key: string): void {
  if (!MEDIA_KEY.test(key)) {
    throw new ApiHttpError(400, "An image reference is invalid. Upload it again.");
  }
}
