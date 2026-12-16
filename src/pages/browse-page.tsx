import { SearchX, Undo2, X } from "lucide-react";
import { BrowseFilters } from "@/components/browse-filters";
import { DownloadCard } from "@/components/downloads/download-card";
import { DownloadGrid, DownloadGridSkeleton } from "@/components/downloads/download-grid";
import { Pagination } from "@/components/pagination";
import { ConfigNotice, EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { formatNumber } from "@/lib/format";
import { useReveal } from "@/lib/motion";
import { useBrowseDownloads } from "@/lib/queries";
import { isSupabaseConfigured } from "@/lib/supabase";
import { useBrowseFilters } from "@/lib/use-browse-filters";
import { usePageTitle } from "@/lib/use-page-title";
import { cn } from "@/lib/utils";
import { PLATFORM_LABELS } from "@/shared/schemas";

const CHIP_CLASS =
  "group inline-flex items-center gap-2 rounded-sm border border-line bg-surface px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-muted transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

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

  const revealScope = useReveal<HTMLDivElement>([downloads.data]);

  const activeCategory = categories.find((item) => item.slug === category);
  const hasChips = Boolean(q || activeCategory || platform !== "all");

  const countLabel = !isSupabaseConfigured
    ? "Vault offline"
    : downloads.isError
      ? "Index unavailable"
      : downloads.data
        ? `${formatNumber(downloads.data.total)} ${downloads.data.total === 1 ? "release" : "releases"}`
        : "Loading index…";

  return (
    <>
      <section className="border-b border-line">
        <div className="container-page py-10 sm:py-14">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="min-w-0">
              <p className="label-mono flex items-center gap-2.5">
                <span className="size-1.5 bg-accent" aria-hidden="true" />
                Catalogue
              </p>
              <h1 className="mt-4 font-condensed text-[clamp(2.9rem,6.5vw,5rem)] font-black uppercase leading-[0.84] tracking-[-0.008em] text-ink">
                Browse the vault
              </h1>
            </div>
            <p
              className="shrink-0 font-mono text-[11px] uppercase tracking-[0.14em] text-faint sm:text-right"
              aria-live="polite"
            >
              {countLabel}
            </p>
          </div>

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
            className="mt-8 xl:hidden"
          />
        </div>
      </section>

      <div className="container-page py-8 sm:py-10">
        {!isSupabaseConfigured ? (
          <ConfigNotice />
        ) : (
          <>
            {hasChips && (
              <div
                role="group"
                aria-label="Active filters"
                className="flex flex-wrap items-center gap-2"
              >
                {q && (
                  <button
                    type="button"
                    className={CHIP_CLASS}
                    onClick={() => filters.onSearchChange("")}
                    title="Remove search filter"
                  >
                    <span className="text-faint">Search</span>
                    <span className="max-w-[14rem] truncate normal-case tracking-normal text-ink">
                      “{q}”
                    </span>
                    <X className="size-3 text-faint transition-colors group-hover:text-accent" aria-hidden="true" />
                  </button>
                )}
                {activeCategory && (
                  <button
                    type="button"
                    className={CHIP_CLASS}
                    onClick={() => filters.onCategoryChange("")}
                    title="Remove category filter"
                  >
                    <span className="text-faint">Category</span>
                    <span className="normal-case tracking-normal text-ink">
                      {activeCategory.name}
                    </span>
                    <X className="size-3 text-faint transition-colors group-hover:text-accent" aria-hidden="true" />
                  </button>
                )}
                {platform !== "all" && (
                  <button
                    type="button"
                    className={CHIP_CLASS}
                    onClick={() => filters.onPlatformChange("all")}
                    title="Remove platform filter"
                  >
                    <span className="text-faint">Platform</span>
                    <span className="normal-case tracking-normal text-ink">
                      {PLATFORM_LABELS[platform]}
                    </span>
                    <X className="size-3 text-faint transition-colors group-hover:text-accent" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onReset}
                  className="ml-1 rounded-sm px-1.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  Clear all
                </button>
              </div>
            )}

            <div ref={revealScope} className={cn(hasChips && "mt-6")}>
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
                  className={cn(
                    "transition-opacity",
                    downloads.isPlaceholderData && "opacity-60",
                  )}
                >
                  <DownloadGrid
                    className={
                      downloads.data.downloads.length === 2 ? "lg:grid-cols-2" : undefined
                    }
                  >
                    {downloads.data.downloads.map((download, index) => (
                      <div
                        key={download.id}
                        data-reveal
                        data-reveal-delay={(index % 3) * 0.05}
                        className="h-full"
                      >
                        <DownloadCard
                          download={download}
                          index={
                            (downloads.data.page - 1) * downloads.data.pageSize + index
                          }
                        />
                      </div>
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
      </div>
    </>
  );
}
