import {
  keepPreviousData,
  useQuery,
  type QueryClient,
} from "@tanstack/react-query";
import { apiFetch } from "@/lib/api";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type {
  AdminDashboardStats,
  CategoryStat,
  DownloadLinkResponse,
  DownloadListResponse,
  DownloadWithCategory,
  Platform,
  PresignResponse,
  PublicStats,
} from "@/types/models";
import type {
  CategoryInput,
  DownloadInput,
  PresignInput,
} from "@/shared/schemas";
import { PLATFORMS } from "@/shared/schemas";

export const PAGE_SIZE = 12;
export const ADMIN_PAGE_SIZE = 15;

export type BrowseSort = "newest" | "popular" | "updated" | "title";

export type BrowseParams = {
  q: string;
  categorySlug: string;
  platform: Platform | "all";
  sort: BrowseSort;
  page: number;
};

const DOWNLOAD_SELECT = "*, category:categories(id,name,slug)";

function sanitizeSearch(value: string): string {
  return value
    .replace(/[%,()\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function usePublicStats() {
  return useQuery({
    queryKey: ["public-stats"],
    enabled: isSupabaseConfigured,
    staleTime: 60_000,
    queryFn: async (): Promise<PublicStats> => {
      const { data, error } = await supabase
        .from("public_stats")
        .select("*")
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ?? { published_count: 0, total_downloads: 0 };
    },
  });
}

export function useCategoryStats() {
  return useQuery({
    queryKey: ["category-stats"],
    enabled: isSupabaseConfigured,
    staleTime: 60_000,
    queryFn: async (): Promise<CategoryStat[]> => {
      const { data, error } = await supabase
        .from("category_stats")
        .select("*")
        .order("name", { ascending: true });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
}

export function useFeaturedDownloads(limit = 4) {
  return useQuery({
    queryKey: ["downloads", "featured", limit],
    enabled: isSupabaseConfigured,
    staleTime: 60_000,
    queryFn: async (): Promise<DownloadWithCategory[]> => {
      const { data, error } = await supabase
        .from("downloads")
        .select(DOWNLOAD_SELECT)
        .eq("status", "published")
        .order("download_count", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(limit)
        .returns<DownloadWithCategory[]>();
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
}

export function useRecentDownloads(limit = 6) {
  return useQuery({
    queryKey: ["downloads", "recent", limit],
    enabled: isSupabaseConfigured,
    staleTime: 30_000,
    queryFn: async (): Promise<DownloadWithCategory[]> => {
      const { data, error } = await supabase
        .from("downloads")
        .select(DOWNLOAD_SELECT)
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(limit)
        .returns<DownloadWithCategory[]>();
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
}

export function useBrowseDownloads(params: BrowseParams) {
  const categoriesQuery = useCategoryStats();
  const categoryId =
    params.categorySlug.length > 0
      ? (categoriesQuery.data?.find((item) => item.slug === params.categorySlug)?.id ?? null)
      : null;
  const categoryPending = params.categorySlug.length > 0 && categoriesQuery.isPending;

  return useQuery({
    queryKey: ["downloads", "browse", params],
    enabled: isSupabaseConfigured && !categoryPending,
    placeholderData: keepPreviousData,
    queryFn: async (): Promise<DownloadListResponse> => {
      if (params.categorySlug && !categoryId) {
        return { downloads: [], total: 0, page: 1, pageSize: PAGE_SIZE };
      }

      const from = (params.page - 1) * PAGE_SIZE;
      let query = supabase
        .from("downloads")
        .select(DOWNLOAD_SELECT, { count: "exact" })
        .eq("status", "published");

      const search = sanitizeSearch(params.q);
      if (search) {
        query = query.or(`title.ilike.%${search}%,game_name.ilike.%${search}%`);
      }
      if (categoryId) query = query.eq("category_id", categoryId);
      if (params.platform !== "all") {
        query = query.eq("platform", params.platform as Platform);
      }

      switch (params.sort) {
        case "popular":
          query = query.order("download_count", { ascending: false });
          break;
        case "updated":
          query = query.order("updated_at", { ascending: false });
          break;
        case "title":
          query = query.order("title", { ascending: true });
          break;
        default:
          query = query.order("created_at", { ascending: false });
      }

      const { data, error, count } = await query
        .range(from, from + PAGE_SIZE - 1)
        .returns<DownloadWithCategory[]>();
      if (error) throw new Error(error.message);

      return {
        downloads: data ?? [],
        total: count ?? 0,
        page: params.page,
        pageSize: PAGE_SIZE,
      };
    },
  });
}

export function useDownloadBySlug(slug: string | undefined) {
  return useQuery({
    queryKey: ["downloads", "detail", slug],
    enabled: isSupabaseConfigured && Boolean(slug),
    retry: false,
    queryFn: async (): Promise<DownloadWithCategory | null> => {
      const { data, error } = await supabase
        .from("downloads")
        .select(DOWNLOAD_SELECT)
        .eq("slug", slug ?? "")
        .eq("status", "published")
        .maybeSingle()
        .returns<DownloadWithCategory>();
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

export function parsePlatform(value: string | null): Platform | "all" {
  return value && (PLATFORMS as readonly string[]).includes(value)
    ? (value as Platform)
    : "all";
}

/* -------------------------------------------------------------------------- */
/* Admin                                                                      */
/* -------------------------------------------------------------------------- */

export function useAdminStats(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "stats"],
    enabled,
    queryFn: () => apiFetch<AdminDashboardStats>("/api/admin/stats"),
  });
}

export type AdminDownloadFilters = {
  q: string;
  status: "all" | "draft" | "published" | "archived";
  category: string;
  page: number;
};

export function useAdminDownloads(filters: AdminDownloadFilters, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "downloads", filters],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => {
      const params = new URLSearchParams({
        q: filters.q,
        status: filters.status,
        category: filters.category,
        page: String(filters.page),
      });
      return apiFetch<DownloadListResponse>(`/api/admin/downloads?${params.toString()}`);
    },
  });
}

export function useAdminDownload(id: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "download", id],
    enabled: enabled && Boolean(id),
    retry: false,
    queryFn: () => apiFetch<{ download: DownloadWithCategory }>(`/api/admin/downloads/${id}`),
  });
}

export async function createDownload(input: DownloadInput): Promise<DownloadWithCategory> {
  const { download } = await apiFetch<{ download: DownloadWithCategory }>(
    "/api/admin/downloads",
    { method: "POST", json: input },
  );
  return download;
}

export async function updateDownload(
  id: string,
  input: DownloadInput,
): Promise<DownloadWithCategory> {
  const { download } = await apiFetch<{ download: DownloadWithCategory }>(
    `/api/admin/downloads/${id}`,
    { method: "PATCH", json: input },
  );
  return download;
}

export async function deleteDownload(id: string): Promise<void> {
  await apiFetch<{ ok: true }>(`/api/admin/downloads/${id}`, { method: "DELETE" });
}

export async function createCategory(input: CategoryInput): Promise<void> {
  await apiFetch<{ ok: true }>("/api/admin/categories", { method: "POST", json: input });
}

export async function updateCategory(id: string, input: CategoryInput): Promise<void> {
  await apiFetch<{ ok: true }>(`/api/admin/categories/${id}`, {
    method: "PATCH",
    json: input,
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await apiFetch<{ ok: true }>(`/api/admin/categories/${id}`, { method: "DELETE" });
}

export async function requestPresignedUpload(input: PresignInput): Promise<PresignResponse> {
  return apiFetch<PresignResponse>("/api/admin/presign", { method: "POST", json: input });
}

export async function requestDownloadLink(id: string): Promise<DownloadLinkResponse> {
  return apiFetch<DownloadLinkResponse>(`/api/download/${id}`, { method: "POST" });
}

export function invalidateDownloadQueries(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: ["downloads"] });
  void queryClient.invalidateQueries({ queryKey: ["public-stats"] });
  void queryClient.invalidateQueries({ queryKey: ["category-stats"] });
  void queryClient.invalidateQueries({ queryKey: ["admin"] });
}
