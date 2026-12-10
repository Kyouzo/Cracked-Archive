import { z } from "zod";

export const PLATFORMS = ["windows", "android", "macos", "linux", "cross-platform"] as const;
export const DOWNLOAD_STATUSES = ["draft", "published", "archived"] as const;

export const PLATFORM_LABELS: Record<(typeof PLATFORMS)[number], string> = {
  windows: "Windows",
  android: "Android",
  macos: "macOS",
  linux: "Linux",
  "cross-platform": "Cross-platform",
};

export const STATUS_LABELS: Record<(typeof DOWNLOAD_STATUSES)[number], string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

export const MAX_FILE_BYTES = 2 * 1024 * 1024 * 1024; // 2 GiB
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MiB
export const MAX_SCREENSHOTS = 8;

/** Extensions accepted for downloadable files. */
export const FILE_EXTENSIONS = [
  "zip",
  "rar",
  "7z",
  "exe",
  "dll",
  "apk",
  "ipa",
  "dmg",
  "pkg",
  "msi",
  "pak",
  "vpk",
  "bin",
  "jar",
] as const;

/** Images accepted for thumbnails and screenshots. */
export const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "avif"] as const;

/** Declared MIME types accepted for downloads (browsers often send octet-stream). */
export const FILE_MIME_TYPES = [
  "application/zip",
  "application/x-zip-compressed",
  "application/x-rar-compressed",
  "application/vnd.rar",
  "application/x-7z-compressed",
  "application/octet-stream",
  "application/x-msdownload",
  "application/vnd.android.package-archive",
  "application/x-apple-diskimage",
  "application/x-msi",
  "application/java-archive",
  "application/vnd.apple.installer+xml",
] as const;

export const IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

export const slugSchema = z
  .string()
  .trim()
  .min(2, "Slug must be at least 2 characters.")
  .max(120, "Slug must be 120 characters or fewer.")
  .regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use lowercase letters, numbers and single hyphens.",
  );

export const categoryInputSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(60),
  slug: slugSchema,
  description: z.string().trim().max(300, "Keep the description under 300 characters."),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

/**
 * Optional outbound link to the release's source (GitHub, GitLab, Codeberg...).
 * Empty string means "no link"; the API stores that as null.
 */
export const sourceUrlSchema = z
  .string()
  .trim()
  .max(500, "Keep the link under 500 characters.")
  .refine(
    (value) => value === "" || /^https?:\/\/[^\s]+$/i.test(value),
    "Enter a full URL starting with https://",
  );

export const downloadInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters.")
    .max(120, "Title must be 120 characters or fewer."),
  slug: z.union([slugSchema, z.literal("")]),
  description: z
    .string()
    .trim()
    .min(10, "Write at least a short description.")
    .max(5000, "Description must be 5000 characters or fewer."),
  category_id: z.uuid("Choose a category."),
  game_name: z.string().trim().max(120, "Game name must be 120 characters or fewer."),
  platform: z.enum(PLATFORMS),
  version: z.string().trim().min(1, "Version is required.").max(40),
  file_name: z.string().trim().min(1, "Upload the downloadable file.").max(255),
  file_key: z.string().trim().min(1, "Upload the downloadable file.").max(512),
  file_size: z.number().int().min(1, "Upload the downloadable file."),
  thumbnail_key: z.string().max(512).nullable(),
  screenshots: z.array(z.string().max(512)).max(MAX_SCREENSHOTS),
  changelog: z.string().trim().max(20000),
  installation_instructions: z.string().trim().max(20000),
  requirements: z.string().trim().max(20000),
  source_url: sourceUrlSchema,
  status: z.enum(DOWNLOAD_STATUSES),
});
export type DownloadInput = z.infer<typeof downloadInputSchema>;

export const presignInputSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("file"),
    filename: z.string().trim().min(1).max(255),
    content_type: z.string().trim().min(1).max(160),
    size: z
      .number()
      .int()
      .positive("File size must be greater than zero.")
      .max(MAX_FILE_BYTES, "Files are limited to 2 GB."),
  }),
  z.object({
    kind: z.literal("image"),
    filename: z.string().trim().min(1).max(255),
    content_type: z.string().trim().min(1).max(160),
    size: z
      .number()
      .int()
      .positive("File size must be greater than zero.")
      .max(MAX_IMAGE_BYTES, "Images are limited to 10 MB."),
  }),
]);
export type PresignInput = z.infer<typeof presignInputSchema>;

export const adminDownloadQuerySchema = z.object({
  q: z.string().trim().max(80).default(""),
  status: z.enum(["all", "draft", "published", "archived"]).default("all"),
  category: z.string().trim().max(60).default(""),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export function fileExtension(filename: string): string {
  const clean = filename.split(/[?#]/)[0] ?? filename;
  const dot = clean.lastIndexOf(".");
  return dot === -1 ? "" : clean.slice(dot + 1).toLowerCase();
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}
