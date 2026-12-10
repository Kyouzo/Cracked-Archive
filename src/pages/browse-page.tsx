import { SearchX, Undo2 } from "lucide-react";
import { BrowseFilters } from "@/components/browse-filters";
import { DownloadCard } from "@/components/downloads/download-card";
import { DownloadGrid, DownloadGridSkeleton } from "@/components/downloads/download-grid";
import { Pagination } from "@/components/pagination";
import { ConfigNotice, EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useBrowseDownloads } from "@/lib/queries";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useBrowseFilters } from "@/lib/use-browse-filters";
import { usePageTitle } from "@/lib/use-page-title";

export function BrowsePage() {
  usePageTitle("Browse releases");

  const filters = useBrowseFilters();
  const { q, page, category, platform, sort, categories, updateParams, onReset } = filters;

  const downloads = useBrowseDownloads({
    q,
    categorySlug: category,
    platform,
    sort,
    page,
  });

  const activeCategory = categories.find((item) => item.slug === category);

  return (
    <section className="container-page py-7 sm:py-9">
      <h1 className="sr-only">Browse releases</h1>

      {!isSupabaseConfigured ? (
        <ConfigNotice />
      ) : (
        <>
          {/* Above xl the same bar lives in the sticky header. */}
          <BrowseFilters
            search={filters.search}
            onSearchChange={filters.onSearchChange}
            onSearchSubmit={filters.onSearchSubmit}
            category={category}
            onCategoryChange={filters.onCategoryChange}
            platform={platform}
            onPlatformChange={filters.onPlatformChange}
            sort={sort}
            onSortChange={filters.onSortChange}
            categories={categories}
            onReset={onReset}
            isFiltered={filters.isFiltered}
            className="xl:hidden"
          />

          {(q || activeCategory || platform !== "all") && (
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-faint">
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
          )}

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
                  <Button variant="secondary" size="sm" onClick={onReset}>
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
  );
}
