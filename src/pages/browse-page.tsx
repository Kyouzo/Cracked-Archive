import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { SearchX, Undo2 } from "lucide-react";
import { BrowseFilters } from "@/components/browse-filters";
import { DownloadCard } from "@/components/downloads/download-card";
import { DownloadGrid, DownloadGridSkeleton } from "@/components/downloads/download-grid";
import { Pagination } from "@/components/pagination";
import { ConfigNotice, EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber } from "@/lib/format";
import {
  parsePlatform,
  useBrowseDownloads,
  useCategoryStats,
  type BrowseSort,
} from "@/lib/queries";
import { isSupabaseConfigured } from "@/lib/supabase";
import { usePageTitle } from "@/lib/use-page-title";

const SORTS: BrowseSort[] = ["newest", "popular", "updated", "title"];

function parseSort(value: string | null): BrowseSort {
  return value && (SORTS as string[]).includes(value) ? (value as BrowseSort) : "newest";
}

function parsePage(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

export function BrowsePage() {
  usePageTitle("Browse releases");

  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q")?.trim() ?? "";
  const category = searchParams.get("category") ?? "";
  const platform = parsePlatform(searchParams.get("platform"));
  const sort = parseSort(searchParams.get("sort"));
  const page = parsePage(searchParams.get("page"));

  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);

  const categories = useCategoryStats();
  const downloads = useBrowseDownloads({
    q,
    categorySlug: category,
    platform,
    sort,
    page,
  });

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next);
  }

  function applySearch() {
    updateParams({ q: search.trim() || null, page: null });
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    if (!value && q) updateParams({ q: null, page: null });
  }

  function handleReset() {
    setSearch("");
    setSearchParams({});
  }

  const isFiltered = Boolean(q || category || platform !== "all" || sort !== "newest");
  const total = downloads.data?.total ?? 0;
  const activeCategory = categories.data?.find((item) => item.slug === category);

  return (
    <>
      <section className="border-b border-line">
        <div className="container-page flex flex-col gap-5 py-10 sm:flex-row sm:items-end sm:justify-between sm:py-14">
          <div>
            <p className="label-mono">The catalogue</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Browse the vault
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">
              Every published release, filterable by game, category and platform. Signed links,
              versioned files, no dead mirrors.
            </p>
          </div>
          <p className="shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-faint">
            {!isSupabaseConfigured ? (
              <span className="text-faint">—</span>
            ) : downloads.isPending ? (
              <Skeleton className="h-3 w-24" />
            ) : (
              `${formatNumber(total)} ${total === 1 ? "release" : "releases"}`
            )}
          </p>
        </div>
      </section>

      <section className="container-page py-8 sm:py-10">
        {!isSupabaseConfigured ? (
          <ConfigNotice />
        ) : (
          <>
            <BrowseFilters
              search={search}
              onSearchChange={handleSearchChange}
              onSearchSubmit={applySearch}
              category={category}
              onCategoryChange={(value) => updateParams({ category: value || null, page: null })}
              platform={platform}
              onPlatformChange={(value) =>
                updateParams({ platform: value === "all" ? null : value, page: null })
              }
              sort={sort}
              onSortChange={(value) =>
                updateParams({ sort: value === "newest" ? null : value, page: null })
              }
              categories={categories.data ?? []}
              onReset={handleReset}
              isFiltered={isFiltered}
            />

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-faint">
              {q && (
                <span>
                  Search <span className="font-mono text-ink">“{q}”</span>
                </span>
              )}
              {activeCategory && (
                <span>
                  Category <span className="font-mono text-ink">{activeCategory.name}</span>
                </span>
              )}
              {platform !== "all" && (
                <span>
                  Platform <span className="font-mono text-ink">{platform}</span>
                </span>
              )}
            </div>

            <div className="mt-6">
              {downloads.isError ? (
                <ErrorState
                  title="The vault did not answer"
                  description="Releases could not be loaded. Retry in a moment."
                  onRetry={() => void downloads.refetch()}
                />
              ) : downloads.isPending ? (
                <DownloadGridSkeleton count={6} />
              ) : downloads.data.downloads.length === 0 ? (
                <EmptyState
                  icon={SearchX}
                  title="No releases match those filters"
                  description="Try a different search term or open the full catalogue."
                  action={
                    <Button variant="secondary" size="sm" onClick={handleReset}>
                      <Undo2 />
                      Reset filters
                    </Button>
                  }
                />
              ) : (
                <div
                  className={
                    downloads.isPlaceholderData
                      ? "opacity-60 transition-opacity"
                      : "transition-opacity"
                  }
                >
                  <DownloadGrid>
                    {downloads.data.downloads.map((download) => (
                      <DownloadCard key={download.id} download={download} />
                    ))}
                  </DownloadGrid>

                  <Pagination
                    className="mt-10"
                    page={downloads.data.page}
                    pageSize={downloads.data.pageSize}
                    total={downloads.data.total}
                    onPageChange={(next) =>
                      updateParams({ page: next === 1 ? null : String(next) })
                    }
                  />
                </div>
              )}
            </div>
          </>
        )}
      </section>
    </>
  );
}
