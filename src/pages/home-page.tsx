import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Boxes,
  Download,
  Layers,
  PackageOpen,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { CategoryCard } from "@/components/categories/category-card";
import { categoryIcon } from "@/components/downloads/category-icon";
import { DownloadCard } from "@/components/downloads/download-card";
import { DownloadGrid, DownloadGridSkeleton } from "@/components/downloads/download-grid";
import { MediaFallback } from "@/components/downloads/media-fallback";
import { Marquee } from "@/components/marquee";
import { MediaImage } from "@/components/media-image";
import { PlatformTag } from "@/components/status-badges";
import { ConfigNotice, EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatBytes, formatCount, formatNumber, mediaUrl } from "@/lib/format";
import { gsap, useReveal } from "@/lib/motion";
import {
  useCategoryStats,
  useFeaturedDownloads,
  usePublicStats,
  useRecentDownloads,
} from "@/lib/queries";
import { isSupabaseConfigured } from "@/lib/supabase";
import { usePageTitle } from "@/lib/use-page-title";
import { cn } from "@/lib/utils";
import type { DownloadWithCategory } from "@/types/models";

const MARQUEE_ITEMS = [
  "Curated game mods",
  "Versioned releases",
  "Checked before publishing",
  "Signed expiring links",
  "Windows · Android · macOS · Linux",
  "No dead mirrors",
];

function StatValue({
  configured,
  loading,
  value,
}: {
  configured: boolean;
  loading: boolean;
  value?: string;
}) {
  if (!configured) return <span className="text-faint">—</span>;
  if (loading) return <Skeleton className="h-8 w-12 rounded-sm sm:h-9 sm:w-16" />;
  return <>{value ?? "—"}</>;
}

function HeroPlate({
  download,
  loading,
  unconfigured,
}: {
  download?: DownloadWithCategory;
  loading: boolean;
  unconfigured: boolean;
}) {
  if (unconfigured) {
    return (
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute -bottom-3 -right-3 hidden size-full border border-accent/25 sm:block"
        />
        <div className="relative overflow-hidden rounded-sm border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="label-mono">Featured release</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
              Offline
            </span>
          </div>
          <div className="aspect-[4/3] w-full border-b border-line">
            <MediaFallback icon={PackageOpen} label="Awaiting connection" />
          </div>
          <div className="p-5">
            <p className="font-condensed text-2xl font-bold uppercase leading-none text-muted">
              Connect Supabase
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-faint">
              Published releases appear on this plate once the vault is reachable.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute -bottom-3 -right-3 hidden size-full border border-accent/20 sm:block"
        />
        <div className="relative overflow-hidden rounded-sm border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="label-mono">Featured release</span>
            <Skeleton className="h-2.5 w-14 rounded-none" />
          </div>
          <Skeleton className="aspect-[4/3] w-full rounded-none" />
          <div className="space-y-3 p-5">
            <Skeleton className="h-2.5 w-24 rounded-none" />
            <Skeleton className="h-8 w-4/5 rounded-none" />
            <div className="flex items-center justify-between border-t border-line pt-3">
              <Skeleton className="h-2.5 w-20 rounded-none" />
              <Skeleton className="h-2.5 w-12 rounded-none" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!download) {
    return (
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute -bottom-3 -right-3 hidden size-full border border-accent/25 sm:block"
        />
        <div className="relative overflow-hidden rounded-sm border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="label-mono">Featured release</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
              Plate 01
            </span>
          </div>
          <div className="aspect-[4/3] w-full border-b border-line">
            <MediaFallback icon={PackageOpen} label="No release yet" />
          </div>
          <div className="p-5">
            <p className="font-condensed text-2xl font-bold uppercase leading-none text-muted">
              Shelves are being stocked
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-faint">
              The first published release will take this plate.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const Icon = categoryIcon(download.category?.slug);
  const cover = mediaUrl(download.thumbnail_key);

  return (
    <div className="relative">
      <div
        aria-hidden="true"
        className="absolute -bottom-3 -right-3 hidden size-full border border-accent/35 sm:block"
      />
      <Link
        to={`/downloads/${download.slug}`}
        className="group relative block overflow-hidden rounded-sm border border-line bg-surface transition-colors hover:border-line-strong"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <span className="label-mono flex items-center gap-2">
            <span className="size-1.5 bg-accent" aria-hidden="true" />
            Featured release
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
            Ref {download.id.slice(0, 6).toUpperCase()}
          </span>
        </div>

        <div className="relative aspect-[4/3] overflow-hidden border-b border-line bg-well">
          <MediaImage
            src={cover}
            alt=""
            loading="eager"
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            fallback={<MediaFallback icon={Icon} label="No preview" />}
          />
          <div className="absolute left-3 top-3">
            <PlatformTag platform={download.platform} />
          </div>
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-sm border border-ink/15 bg-black/65 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-ink backdrop-blur-sm">
            <Download className="size-3" aria-hidden="true" />
            {formatCount(download.download_count)}
          </span>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <span className="label-mono flex min-w-0 items-center gap-1.5">
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{download.category?.name ?? "Uncategorized"}</span>
            </span>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
              v{download.version}
            </span>
          </div>

          <div className="mt-3 flex items-start justify-between gap-3">
            <h2 className="line-clamp-2 font-condensed text-[clamp(1.65rem,2.5vw,2.15rem)] font-black uppercase leading-[0.95] text-ink transition-colors group-hover:text-accent">
              {download.title}
            </h2>
            <ArrowUpRight
              className="mt-1 size-5 shrink-0 text-faint transition-[color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
              aria-hidden="true"
            />
          </div>

          <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3 font-mono text-[11px] text-faint">
            <span className="truncate">{download.game_name || "General utility"}</span>
            <span className="shrink-0 tabular-nums">{formatBytes(download.file_size)}</span>
          </div>
        </div>
      </Link>
    </div>
  );
}

function Hero({
  stats,
  featured,
  categories,
}: {
  stats: ReturnType<typeof usePublicStats>;
  featured: ReturnType<typeof useFeaturedDownloads>;
  categories: ReturnType<typeof useCategoryStats>;
}) {
  const heroRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = heroRef.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
      tl.fromTo(
        "[data-hero-item]",
        { autoAlpha: 0, y: 30 },
        { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.07 },
      ).fromTo(
        "[data-hero-plate]",
        { autoAlpha: 0, y: 36 },
        { autoAlpha: 1, y: 0, duration: 1.1 },
        0.18,
      );
    });
    return () => mm.revert();
  }, []);

  return (
    <section ref={heroRef} className="relative overflow-hidden border-b border-line">
      <div
        aria-hidden="true"
        className="bg-grid mask-fade-bottom pointer-events-none absolute inset-0 opacity-70"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-56 right-[-10%] size-[640px] rounded-full bg-accent/[0.08] blur-3xl"
      />

      <div className="container-page relative grid items-center gap-12 pb-16 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)] lg:gap-14 lg:pb-20 lg:pt-20">
        <div>
          <p data-hero-item className="label-mono inline-flex items-center gap-2.5">
            <span className="size-1.5 bg-accent" aria-hidden="true" />
            Vault index — curated releases
          </p>

          <h1
            data-hero-item
            className="mt-6 font-condensed text-[clamp(3.4rem,8.6vw,8rem)] font-black uppercase leading-[0.84] tracking-[-0.01em] text-ink"
          >
            <span className="block">Mods that</span>
            <span className="block">actually</span>
            <span className="block text-accent">work.</span>
          </h1>

          <p
            data-hero-item
            className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base"
          >
            Injectors, trainers, visual overhauls and tools — versioned, checked before publishing
            and delivered through short-lived signed links.
          </p>

          <div data-hero-item className="mt-8 flex flex-wrap items-center gap-3">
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

          <dl
            data-hero-item
            className="mt-12 grid max-w-xl grid-cols-3 divide-x divide-line border-y border-line"
          >
            <div className="px-4 py-4 first:pl-0 sm:px-6 sm:py-5">
              <dt className="label-mono">Releases</dt>
              <dd className="mt-2 font-condensed text-[2rem] font-bold leading-none tabular-nums text-ink sm:text-[2.5rem]">
                <StatValue
                  configured={isSupabaseConfigured}
                  loading={stats.isPending}
                  value={stats.data ? formatNumber(stats.data.published_count) : undefined}
                />
              </dd>
            </div>
            <div className="px-4 py-4 sm:px-6 sm:py-5">
              <dt className="label-mono">Downloads</dt>
              <dd className="mt-2 font-condensed text-[2rem] font-bold leading-none tabular-nums text-ink sm:text-[2.5rem]">
                <StatValue
                  configured={isSupabaseConfigured}
                  loading={stats.isPending}
                  value={stats.data ? formatCount(stats.data.total_downloads) : undefined}
                />
              </dd>
            </div>
            <div className="px-4 py-4 last:pr-0 sm:px-6 sm:py-5">
              <dt className="label-mono">Categories</dt>
              <dd className="mt-2 font-condensed text-[2rem] font-bold leading-none tabular-nums text-ink sm:text-[2.5rem]">
                <StatValue
                  configured={isSupabaseConfigured}
                  loading={categories.isPending}
                  value={categories.data ? formatNumber(categories.data.length) : undefined}
                />
              </dd>
            </div>
          </dl>
        </div>

        <div data-hero-plate className="relative">
          <HeroPlate
            download={featured.data?.[0]}
            loading={isSupabaseConfigured && featured.isPending}
            unconfigured={!isSupabaseConfigured}
          />
        </div>
      </div>
    </section>
  );
}

function SectionHead({
  index,
  label,
  title,
  action,
}: {
  index: string;
  label: string;
  title: string;
  action?: { label: string; to: string };
}) {
  return (
    <div
      data-reveal
      className="flex items-end justify-between gap-6 border-b border-line pb-5"
    >
      <div className="min-w-0">
        <p className="label-mono flex items-center gap-2.5">
          <span className="text-accent">{index}</span>
          <span className="h-px w-6 bg-line-strong" aria-hidden="true" />
          {label}
        </p>
        <h2 className="mt-3 font-condensed text-[clamp(2rem,4.4vw,3.25rem)] font-black uppercase leading-[0.86] tracking-[-0.005em] text-ink">
          {title}
        </h2>
      </div>
      {action && (
        <Link
          to={action.to}
          className="group inline-flex shrink-0 items-center gap-1.5 pb-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted transition-colors hover:text-ink"
        >
          {action.label}
          <ArrowUpRight
            className="size-3.5 text-faint transition-[color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}

function RevealItem({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div data-reveal data-reveal-delay={delay} className={cn("h-full", className)}>
      {children}
    </div>
  );
}

function FeaturedSection({ query }: { query: ReturnType<typeof useFeaturedDownloads> }) {
  const scope = useReveal<HTMLElement>([query.data]);
  const items = query.data ?? [];
  const columns = items.length <= 2 ? "lg:grid-cols-2" : "lg:grid-cols-4";

  return (
    <section ref={scope} className="container-page py-14 sm:py-20">
      <SectionHead
        index="01"
        label="Popular this cycle"
        title="Most downloaded"
        action={{ label: "View all", to: "/browse?sort=popular" }}
      />

      <div className="mt-8">
        {query.isPending ? (
          <DownloadGridSkeleton count={4} className="lg:grid-cols-4" />
        ) : query.isError ? (
          <ErrorState
            title="Releases could not be loaded"
            description="The vault did not answer. Retry in a moment."
            onRetry={() => void query.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={PackageOpen}
            title="The shelves are still empty"
            description="Releases published from the admin dashboard appear here."
          />
        ) : (
          <DownloadGrid className={columns}>
            {items.map((download, index) => (
              <RevealItem key={download.id} delay={(index % 4) * 0.06}>
                <DownloadCard download={download} index={index} eager />
              </RevealItem>
            ))}
          </DownloadGrid>
        )}
      </div>
    </section>
  );
}

function CategoriesSection({ query }: { query: ReturnType<typeof useCategoryStats> }) {
  const scope = useReveal<HTMLElement>([query.data]);
  const items = query.data ?? [];

  return (
    <section id="categories" ref={scope} className="container-page scroll-mt-24 py-14 sm:py-20">
      <SectionHead
        index="02"
        label="Find your corner"
        title="Browse by category"
        action={{ label: "All releases", to: "/browse" }}
      />

      <div className="mt-8">
        {query.isPending ? (
          <div className="divide-y divide-line border-y border-line">
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="flex items-center gap-4 px-1 py-5 sm:gap-5 sm:px-4">
                <Skeleton className="h-3 w-6 rounded-none" />
                <Skeleton className="size-10 rounded-sm sm:size-11" />
                <div className="min-w-0 flex-1 space-y-2">
                  <Skeleton className="h-5 w-44 max-w-full rounded-none" />
                  <Skeleton className="h-3 w-72 max-w-full rounded-none" />
                </div>
              </div>
            ))}
          </div>
        ) : query.isError ? (
          <ErrorState
            title="Categories could not be loaded"
            description="The vault did not answer. Retry in a moment."
            onRetry={() => void query.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="No categories yet"
            description="Categories created in the admin dashboard appear here."
          />
        ) : (
          <div className="divide-y divide-line border-y border-line">
            {items.map((category, index) => (
              <div key={category.id} data-reveal data-reveal-delay={(index % 4) * 0.05}>
                <CategoryCard category={category} index={index} />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

function RecentSection({ query }: { query: ReturnType<typeof useRecentDownloads> }) {
  const scope = useReveal<HTMLElement>([query.data]);
  const items = query.data ?? [];

  return (
    <section ref={scope} className="container-page py-14 sm:py-20">
      <SectionHead
        index="03"
        label="Fresh out of the workshop"
        title="Recently added"
        action={{ label: "Browse all", to: "/browse" }}
      />

      <div className="mt-8">
        {query.isPending ? (
          <DownloadGridSkeleton count={3} />
        ) : query.isError ? (
          <ErrorState
            title="Releases could not be loaded"
            description="The vault did not answer. Retry in a moment."
            onRetry={() => void query.refetch()}
          />
        ) : items.length === 0 ? (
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
          <DownloadGrid className={items.length === 1 ? "lg:grid-cols-2" : undefined}>
            {items.map((download, index) => (
              <RevealItem key={download.id} delay={(index % 3) * 0.06}>
                <DownloadCard download={download} index={index} />
              </RevealItem>
            ))}

            {items.length < 3 && (
              <Link
                to="/browse"
                data-reveal
                data-reveal-delay={items.length * 0.06}
                className={cn(
                  "group relative flex h-full min-h-[260px] flex-col justify-between overflow-hidden rounded-sm border border-dashed border-line-strong bg-surface/40 p-5 transition-colors hover:border-accent/60 hover:bg-surface sm:p-6",
                  items.length === 2 && "sm:col-span-2 lg:col-span-1",
                )}
              >
                <div
                  aria-hidden="true"
                  className="bg-grid-fine pointer-events-none absolute inset-0 opacity-60"
                />
                <div className="relative flex items-center justify-between">
                  <span className="label-mono">Full catalogue</span>
                  <ArrowUpRight
                    className="size-4 text-faint transition-[color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
                    aria-hidden="true"
                  />
                </div>
                <div className="relative">
                  <p className="font-condensed text-[clamp(1.9rem,3vw,2.5rem)] font-black uppercase leading-[0.9] text-ink">
                    Browse the whole vault
                  </p>
                  <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-muted">
                    Filter every release by game, platform or category.
                  </p>
                </div>
              </Link>
            )}
          </DownloadGrid>
        )}
      </div>
    </section>
  );
}

function CtaBand() {
  const scope = useReveal<HTMLElement>([]);

  return (
    <section ref={scope} className="container-page pb-4 pt-2 sm:pb-8">
      <div
        data-reveal
        className="relative overflow-hidden rounded-sm bg-accent text-accent-ink"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-8 right-2 select-none font-condensed text-[10rem] font-black uppercase leading-none text-accent-ink/[0.08] sm:text-[15rem] lg:right-10"
        >
          Vault
        </span>

        <div className="relative flex flex-col gap-8 px-6 py-10 sm:px-10 sm:py-12 lg:flex-row lg:items-end lg:justify-between lg:px-12">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-accent-ink/70">
              The whole index
            </p>
            <h2 className="mt-3 font-condensed text-[clamp(2.4rem,5vw,4rem)] font-black uppercase leading-[0.86] tracking-[-0.005em]">
              Search the full vault.
            </h2>
            <p className="mt-4 max-w-lg text-[14px] leading-relaxed text-accent-ink/80">
              Every release is filed by game, platform and category — versioned files, clean
              notes, no dead mirrors.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-accent-ink/80">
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

          <Link
            to="/browse"
            className="group inline-flex h-12 shrink-0 items-center justify-center gap-2 self-start rounded-sm bg-canvas px-6 text-[14px] font-semibold text-ink transition-colors hover:bg-ink hover:text-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-canvas focus-visible:ring-offset-2 focus-visible:ring-offset-accent lg:self-auto"
          >
            Start browsing
            <ArrowRight
              className="size-4 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  usePageTitle();

  const stats = usePublicStats();
  const featured = useFeaturedDownloads(4);
  const recent = useRecentDownloads(6);
  const categories = useCategoryStats();

  return (
    <>
      <Hero stats={stats} featured={featured} categories={categories} />
      <Marquee items={MARQUEE_ITEMS} />

      {!isSupabaseConfigured ? (
        <div className="container-page py-12">
          <ConfigNotice />
        </div>
      ) : (
        <>
          <FeaturedSection query={featured} />
          <CategoriesSection query={categories} />
          <RecentSection query={recent} />
          <CtaBand />
        </>
      )}
    </>
  );
}
