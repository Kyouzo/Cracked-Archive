import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Download,
  Layers,
  PackageOpen,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { CategoryCard } from "@/components/categories/category-card";
import { DownloadCard } from "@/components/downloads/download-card";
import { DownloadGrid, DownloadGridSkeleton } from "@/components/downloads/download-grid";
import { ConfigNotice, EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount, formatNumber } from "@/lib/format";
import { useCategoryStats, useFeaturedDownloads, usePublicStats, useRecentDownloads } from "@/lib/queries";
import { isSupabaseConfigured } from "@/lib/supabase";
import { usePageTitle } from "@/lib/use-page-title";

function SectionHead({
  label,
  title,
  action,
}: {
  label: string;
  title: string;
  action?: { label: string; to: string };
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="label-mono">{label}</p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-ink sm:text-2xl">
          {title}
        </h2>
      </div>
      {action && (
        <Link
          to={action.to}
          className="group inline-flex shrink-0 items-center gap-1.5 pb-0.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
        >
          {action.label}
          <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      )}
    </div>
  );
}

export function HomePage() {
  usePageTitle();

  const stats = usePublicStats();
  const featured = useFeaturedDownloads(4);
  const recent = useRecentDownloads(6);
  const categories = useCategoryStats();

  const categoriesList = categories.data ?? [];
  const published = stats.data?.published_count;
  const downloads = stats.data?.total_downloads;

  return (
    <>
      <section className="relative overflow-hidden border-b border-line">
        <div className="bg-grid mask-fade-bottom pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -top-48 right-0 size-[560px] rounded-full bg-accent/[0.07] blur-3xl" />

        <div className="container-page relative pb-16 pt-16 sm:pb-20 sm:pt-24">
          <p className="label-mono animate-fade inline-flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
            Curated releases · verified files
          </p>

          <h1 className="animate-rise mt-6 max-w-3xl text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.035em] text-ink sm:text-6xl lg:text-[4.25rem]">
            The vault for game mods that{" "}
            <span className="text-accent">actually work</span>.
          </h1>

          <p className="animate-rise mt-5 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base [animation-delay:80ms]">
            Injectors, trainers, visual overhauls and tools — versioned, checked before
            publishing and delivered through short-lived signed links.
          </p>

          <div className="animate-rise mt-8 flex flex-wrap items-center gap-3 [animation-delay:140ms]">
            <Button asChild size="lg">
              <Link to="/browse">
                Browse the vault
                <ArrowRight />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link to="/browse?sort=popular">
                <Download />
                Most downloaded
              </Link>
            </Button>
          </div>

          <dl className="animate-rise mt-14 grid max-w-xl grid-cols-3 divide-x divide-line overflow-hidden rounded-xl border border-line bg-surface/70 backdrop-blur [animation-delay:200ms]">
            <div className="p-4 sm:p-5">
              <dt className="label-mono">Releases</dt>
              <dd className="mt-2 text-xl font-semibold tabular-nums text-ink sm:text-2xl">
                {!isSupabaseConfigured ? (
                  <span className="text-faint">—</span>
                ) : published === undefined ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  formatNumber(published)
                )}
              </dd>
            </div>
            <div className="p-4 sm:p-5">
              <dt className="label-mono">Downloads</dt>
              <dd className="mt-2 text-xl font-semibold tabular-nums text-ink sm:text-2xl">
                {!isSupabaseConfigured ? (
                  <span className="text-faint">—</span>
                ) : downloads === undefined ? (
                  <Skeleton className="h-7 w-12" />
                ) : (
                  formatCount(downloads)
                )}
              </dd>
            </div>
            <div className="p-4 sm:p-5">
              <dt className="label-mono">Categories</dt>
              <dd className="mt-2 text-xl font-semibold tabular-nums text-ink sm:text-2xl">
                {!isSupabaseConfigured ? (
                  <span className="text-faint">—</span>
                ) : categories.data === undefined ? (
                  <Skeleton className="h-7 w-8" />
                ) : (
                  formatNumber(categoriesList.length)
                )}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {!isSupabaseConfigured ? (
        <div className="container-page py-12">
          <ConfigNotice />
        </div>
      ) : (
        <>
          <section className="container-page py-14 sm:py-16">
            <SectionHead
              label="Popular this cycle"
              title="Most downloaded"
              action={{ label: "View all", to: "/browse?sort=popular" }}
            />
            <div className="mt-7">
              {featured.isPending ? (
                <DownloadGridSkeleton count={4} className="lg:grid-cols-4" />
              ) : featured.isError ? (
                <ErrorState
                  title="Releases could not be loaded"
                  description="The vault did not answer. Retry in a moment."
                  onRetry={() => void featured.refetch()}
                />
              ) : featured.data.length === 0 ? (
                <EmptyState
                  icon={PackageOpen}
                  title="The shelves are still empty"
                  description="Releases published from the admin dashboard appear here."
                />
              ) : (
                <DownloadGrid className="lg:grid-cols-4">
                  {featured.data.map((download) => (
                    <DownloadCard key={download.id} download={download} eager />
                  ))}
                </DownloadGrid>
              )}
            </div>
          </section>

          <section id="categories" className="container-page scroll-mt-24 border-t border-line py-14 sm:py-16">
            <SectionHead
              label="Find your corner"
              title="Browse by category"
              action={{ label: "All releases", to: "/browse" }}
            />
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.isPending
                ? Array.from({ length: 6 }, (_, index) => (
                    <Skeleton key={index} className="h-[168px] rounded-xl" />
                  ))
                : categoriesList.map((category) => (
                    <CategoryCard key={category.id} category={category} />
                  ))}
            </div>
          </section>

          <section className="container-page border-t border-line py-14 sm:py-16">
            <SectionHead
              label="Fresh out of the workshop"
              title="Recently added"
              action={{ label: "Browse all", to: "/browse" }}
            />
            <div className="mt-7">
              {recent.isPending ? (
                <DownloadGridSkeleton count={6} />
              ) : recent.isError ? (
                <ErrorState
                  title="Releases could not be loaded"
                  description="The vault did not answer. Retry in a moment."
                  onRetry={() => void recent.refetch()}
                />
              ) : recent.data.length === 0 ? (
                <EmptyState
                  icon={PackageOpen}
                  title="Nothing published yet"
                  description="New releases land here the moment an administrator publishes them."
                  action={
                    <Button asChild variant="secondary" size="sm">
                      <Link to="/browse">
                        Open browse
                        <ArrowRight />
                      </Link>
                    </Button>
                  }
                />
              ) : (
                <DownloadGrid>
                  {recent.data.map((download) => (
                    <DownloadCard key={download.id} download={download} />
                  ))}
                </DownloadGrid>
              )}
            </div>
          </section>

          <section className="container-page pb-2 pt-4">
            <div className="relative overflow-hidden rounded-2xl border border-line bg-surface px-6 py-10 sm:px-10 sm:py-12">
              <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-accent/[0.08] blur-3xl" />
              <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="label-mono">Everything in one place</p>
                  <h2 className="mt-2 max-w-lg text-2xl font-semibold tracking-tight text-ink">
                    Search the full vault by game, platform or category.
                  </h2>
                  <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-faint">
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="size-3.5" aria-hidden="true" />
                      Verified uploads
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Layers className="size-3.5" aria-hidden="true" />
                      Versioned releases
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Timer className="size-3.5" aria-hidden="true" />
                      Expiring links
                    </span>
                  </div>
                </div>
                <Button asChild size="lg" className="shrink-0">
                  <Link to="/browse">
                    Start browsing
                    <ArrowRight />
                  </Link>
                </Button>
              </div>
            </div>
          </section>
        </>
      )}
    </>
  );
}
