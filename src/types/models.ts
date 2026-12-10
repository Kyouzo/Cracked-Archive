import type { Enums, Tables, Views } from "@/types/database";

export type Category = Tables<"categories">;
export type CategoryStat = Views<"category_stats">;
export type PublicStats = Views<"public_stats">;
export type Download = Tables<"downloads">;
export type Profile = Tables<"profiles">;

export type DownloadStatus = Enums<"download_status">;
export type Platform = Enums<"platform_type">;

export type CategorySummary = Pick<Category, "id" | "name" | "slug">;

export type DownloadWithCategory = Download & {
  category: CategorySummary | null;
};

export type DownloadListResponse = {
  downloads: DownloadWithCategory[];
  total: number;
  page: number;
  pageSize: number;
};

export type AdminDashboardStats = {
  published: number;
  drafts: number;
  archived: number;
  total_downloads: number;
  downloads_7d: number;
  categories: number;
};

export type PresignResponse = {
  uploadUrl: string;
  key: string;
  expiresIn: number;
  publicUrl: string | null;
};

export type DownloadLinkResponse = {
  url: string;
  fileName: string;
  expiresIn: number;
};

export type ApiError = {
  error: string;
  details?: Record<string, string[]>;
};
