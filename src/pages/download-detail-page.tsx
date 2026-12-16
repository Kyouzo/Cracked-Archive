import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileArchive,
  Image as ImageIcon,
  PackageOpen,
} from "lucide-react";
import { toast } from "sonner";
import { categoryIcon } from "@/components/downloads/category-icon";
import { MediaFallback } from "@/components/downloads/media-fallback";
import { MediaImage } from "@/components/media-image";
import { PlatformTag, StatusBadge } from "@/components/status-badges";
import { ConfigNotice, EmptyState, ErrorState, Spinner } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/errors";
import { formatBytes, formatCount, formatDate, mediaUrl } from "@/lib/format";
import { requestDownloadLink, useDownloadBySlug } from "@/lib/queries";
import { isSupabaseConfigured } from "@/lib/supabase";
import { usePageTitle } from "@/lib/use-page-title";
import { cn } from "@/lib/utils";
import { PLATFORM_LABELS } from "@/shared/schemas";
import type { DownloadWithCategory } from "@/types/models";

function fileType(name: string): string {
  const extension = name.split(".").pop();
  return extension && extension !== name ? extension.toUpperCase() : "FILE";
}

/** "github.com/Kyouzo/Cracked-Archive" — host plus path, protocol dropped. */
function sourceHost(url: string): string {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.host}${path}`;
  } catch {
    return url;
  }
}

function MetaRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">{label}</dt>
      <dd
        className={cn(
          "min-w-0 truncate text-right text-[13px] text-ink",
          mono && "font-mono text-[12px]",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

function Section({
  index,
  title,
  id,
  children,
}: {
  index: string;
  title: string;
  id?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line pt-7">
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[11px] font-medium tabular-nums tracking-[0.14em] text-accent">
          {index}
        </span>
        <h2 className="label-mono text-muted">{title}</h2>
        <span aria-hidden="true" className="ml-2 h-px flex-1 bg-line" />
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function DownloadBody({ download }: { download: DownloadWithCategory }) {
  const [busy, setBusy] = useState(false);
  const [shotIndex, setShotIndex] = useState<number | null>(null);
  const Icon = categoryIcon(download.category?.slug);
  const cover = mediaUrl(download.thumbnail_key);
  const shots = download.screenshots
    .map((key) => mediaUrl(key))
    .filter((url): url is string => Boolean(url));

  const hasInstall = download.installation_instructions.trim().length > 0;
  const hasRequirements = download.requirements.trim().length > 0;
  const hasChangelog = download.changelog.trim().length > 0;

  let step = 0;
  const number = () => String((step += 1)).padStart(2, "0");
  const aboutNo = number();
  const shotsNo = shots.length > 0 ? number() : null;
  const installNo = hasInstall ? number() : null;
  const requirementsNo = hasRequirements ? number() : null;
  const changelogNo = hasChangelog ? number() : null;

  async function handleDownload() {
    setBusy(true);
    try {
      const link = await requestDownloadLink(download.id);
      const anchor = document.createElement("a");
      anchor.href = link.url;
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      toast.success("Download started", {
        description: `Signed link valid for ${Math.round(link.expiresIn / 60)} minutes.`,
      });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const activeShot = shotIndex !== null ? shots[shotIndex] : undefined;
  const ref = download.id.slice(0, 8).toUpperCase();
  const published = download.status === "published";
  const downloadLabel = published
    ? busy
      ? "Preparing link…"
      : "Download release"
    : "Not published";

  return (
    <article className="container-page py-7 sm:py-10">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 font-mono text-[11px] text-faint"
      >
        <Link to="/browse" className="transition-colors hover:text-ink">
          Browse
        </Link>
        {download.category && (
          <>
            <span aria-hidden="true">/</span>
            <Link
              to={`/browse?category=${encodeURIComponent(download.category.slug)}`}
              className="transition-colors hover:text-ink"
            >
              {download.category.name}
            </Link>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="truncate text-muted">{download.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-14">
        <div className="min-w-0">
          <div className="relative aspect-[16/9] overflow-hidden rounded-sm border border-line bg-well">
            <MediaImage
              src={cover}
              alt={`${download.title} cover`}
              loading="eager"
              className="size-full object-cover"
              fallback={<MediaFallback icon={Icon} label="Cover plate" />}
            />
            <div className="absolute left-3 top-3 flex items-center gap-2">
              <PlatformTag platform={download.platform} />
              {download.status !== "published" && <StatusBadge status={download.status} />}
            </div>
            <span className="absolute bottom-3 left-3 inline-flex items-center rounded-sm border border-ink/15 bg-black/65 px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink backdrop-blur-sm">
              Ref {ref}
            </span>
          </div>

          <div className="mt-6">
            <div className="label-mono flex items-center gap-1.5">
              <Icon className="size-3.5" aria-hidden="true" />
              {download.category?.name ?? "Uncategorized"}
            </div>
            <h1 className="mt-3 font-condensed text-[clamp(2.3rem,5vw,3.9rem)] font-black uppercase leading-[0.88] tracking-[-0.005em] text-ink">
              {download.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-faint">
              <span>{download.game_name || "General utility"}</span>
              <span aria-hidden="true" className="h-3 w-px bg-line-strong" />
              <span>v{download.version}</span>
              <span aria-hidden="true" className="h-3 w-px bg-line-strong" />
              <span>Updated {formatDate(download.updated_at)}</span>
            </div>

            {/* The sticky file card sits after the write-up on mobile, so the
                primary action stays next to the title where it is reachable. */}
            <div className="mt-6 lg:hidden">
              <Button
                className="w-full"
                size="lg"
                onClick={() => void handleDownload()}
                disabled={busy || !published}
              >
                {busy ? <Spinner /> : <Download />}
                {downloadLabel}
              </Button>
              <p className="mt-2.5 text-center text-[11px] leading-relaxed text-faint">
                Signed link expires after two minutes.
              </p>
            </div>
          </div>

          <div className="mt-9 space-y-9">
            <Section index={aboutNo} title="About this release">
              <p className="prose-content max-w-2xl">{download.description}</p>
            </Section>

            {shots.length > 0 && shotsNo && (
              <Section index={shotsNo} title="Screenshots">
                <div className="grid gap-3 sm:grid-cols-2">
                  {shots.map((url, index) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setShotIndex(index)}
                      aria-label={`Open screenshot ${index + 1} of ${shots.length}`}
                      className="group relative overflow-hidden rounded-sm border border-line bg-well transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <div className="aspect-video w-full overflow-hidden">
                        <MediaImage
                          src={url}
                          alt={`${download.title} screenshot ${index + 1}`}
                          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                          fallback={
                            <MediaFallback
                              icon={ImageIcon}
                              label={`Shot ${String(index + 1).padStart(2, "0")}`}
                            />
                          }
                        />
                      </div>
                      <span className="absolute left-2.5 top-2.5 inline-flex items-center rounded-sm border border-ink/15 bg-black/65 px-1.5 py-0.5 font-mono text-[10px] tabular-nums tracking-[0.12em] text-ink backdrop-blur-sm">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                    </button>
                  ))}
                </div>
              </Section>
            )}

            {hasInstall && installNo && (
              <Section index={installNo} title="Installation">
                <div className="overflow-hidden rounded-sm border border-line bg-well">
                  <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
                    <span className="label-mono">install.txt</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                      Plain text
                    </span>
                  </div>
                  <p className="prose-content whitespace-pre-wrap p-4 font-mono text-[13px] leading-relaxed sm:p-5">
                    {download.installation_instructions}
                  </p>
                </div>
              </Section>
            )}

            {hasRequirements && requirementsNo && (
              <Section index={requirementsNo} title="Requirements">
                <p className="prose-content max-w-2xl">{download.requirements}</p>
              </Section>
            )}

            {hasChangelog && changelogNo && (
              <Section index={changelogNo} title={`Changelog · v${download.version}`}>
                <p className="prose-content max-w-2xl">{download.changelog}</p>
              </Section>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-sm border border-line bg-surface">
            <div className="border-b border-line p-5">
              <div className="flex items-center justify-between gap-3">
                <p className="label-mono">Release file</p>
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                  {fileType(download.file_name)}
                </span>
              </div>
              <p
                className="mt-2.5 truncate font-mono text-[12px] text-muted"
                title={download.file_name}
              >
                {download.file_name}
              </p>
              <p className="mt-1 font-mono text-[11px] text-faint">
                {formatBytes(download.file_size)}
              </p>

              <Button
                className="mt-4 w-full"
                size="lg"
                onClick={() => void handleDownload()}
                disabled={busy || !published}
              >
                {busy ? <Spinner /> : <Download />}
                {downloadLabel}
              </Button>
              <p className="mt-2.5 text-center text-[11px] leading-relaxed text-faint">
                Signed link expires after two minutes.
              </p>
            </div>

            <dl className="divide-y divide-line px-5 py-1.5">
              <MetaRow label="Version" value={`v${download.version}`} mono />
              <MetaRow label="Platform" value={PLATFORM_LABELS[download.platform]} />
              <MetaRow label="Category" value={download.category?.name ?? "Uncategorized"} />
              <MetaRow label="Size" value={formatBytes(download.file_size)} mono />
              <MetaRow label="Downloads" value={formatCount(download.download_count)} mono />
              <MetaRow label="Updated" value={formatDate(download.updated_at)} />
              <MetaRow label="Ref" value={ref} mono />
            </dl>

            <div className="border-t border-line p-5">
              {download.source_url && (
                <>
                  <p className="label-mono">Source</p>
                  <a
                    href={download.source_url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-2.5 flex items-center justify-between gap-2 rounded-sm border border-line bg-well px-3 py-2 transition-colors hover:border-line-strong"
                  >
                    <span className="min-w-0 truncate font-mono text-[12px] text-muted">
                      {sourceHost(download.source_url)}
                    </span>
                    <ExternalLink className="size-3.5 shrink-0 text-faint" aria-hidden="true" />
                  </a>
                </>
              )}
              <div
                className={cn(
                  "flex items-start gap-2.5 text-[12px] leading-relaxed text-faint",
                  download.source_url && "mt-4",
                )}
              >
                <FileArchive className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>
                  Files are stored privately and streamed through a signed redirect. No permanent
                  public URLs.
                </p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <Dialog
        open={shotIndex !== null}
        onOpenChange={(open) => {
          if (!open) setShotIndex(null);
        }}
      >
        <DialogContent className="max-w-5xl border-line-strong bg-canvas p-2 sm:p-3" hideClose={false}>
          <DialogTitle className="sr-only">Screenshots</DialogTitle>
          {activeShot && (
            <div className="relative">
              <div className="flex max-h-[80svh] w-full items-center justify-center overflow-hidden rounded-sm">
                <MediaImage
                  src={activeShot}
                  alt={`${download.title} screenshot ${(shotIndex ?? 0) + 1}`}
                  className="max-h-[80svh] w-full rounded-sm object-contain"
                  fallback={
                    <div className="aspect-video w-full">
                      <MediaFallback icon={ImageIcon} label="Screenshot unavailable" />
                    </div>
                  }
                />
              </div>
              {shots.length > 1 && (
                <>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label="Previous screenshot"
                    className="absolute left-3 top-1/2 -translate-y-1/2"
                    onClick={() =>
                      setShotIndex((current) =>
                        current === null ? current : (current - 1 + shots.length) % shots.length,
                      )
                    }
                  >
                    <ChevronLeft />
                  </Button>
                  <Button
                    variant="secondary"
                    size="icon"
                    aria-label="Next screenshot"
                    className="absolute right-12 top-1/2 -translate-y-1/2"
                    onClick={() =>
                      setShotIndex((current) =>
                        current === null ? current : (current + 1) % shots.length,
                      )
                    }
                  >
                    <ChevronRight />
                  </Button>
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-sm border border-ink/15 bg-black/70 px-2.5 py-1 font-mono text-[11px] tabular-nums text-ink backdrop-blur-sm">
                    {(shotIndex ?? 0) + 1} / {shots.length}
                  </span>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </article>
  );
}

function DetailSkeleton() {
  return (
    <div className="container-page py-7 sm:py-10">
      <div className="flex items-center gap-2">
        <Skeleton className="h-3 w-14 rounded-none" />
        <Skeleton className="h-3 w-20 rounded-none" />
      </div>

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] xl:gap-14">
        <div>
          <Skeleton className="aspect-[16/9] w-full rounded-sm border border-line" />
          <Skeleton className="mt-6 h-3 w-28 rounded-none" />
          <Skeleton className="mt-4 h-12 w-3/4 rounded-none" />
          <div className="mt-5 flex flex-wrap gap-4">
            <Skeleton className="h-3 w-24 rounded-none" />
            <Skeleton className="h-3 w-16 rounded-none" />
            <Skeleton className="h-3 w-32 rounded-none" />
          </div>
          <div className="mt-10 space-y-4 border-t border-line pt-8">
            <Skeleton className="h-3 w-32 rounded-none" />
            <Skeleton className="h-4 w-full rounded-none" />
            <Skeleton className="h-4 w-11/12 rounded-none" />
            <Skeleton className="h-4 w-2/3 rounded-none" />
          </div>
        </div>

        <div className="h-fit rounded-sm border border-line bg-surface p-5">
          <Skeleton className="h-3 w-24 rounded-none" />
          <Skeleton className="mt-3 h-4 w-48 rounded-none" />
          <Skeleton className="mt-2 h-3 w-20 rounded-none" />
          <Skeleton className="mt-5 h-12 w-full rounded-sm" />
          <div className="mt-5 space-y-3 border-t border-line pt-4">
            <Skeleton className="h-3 w-full rounded-none" />
            <Skeleton className="h-3 w-full rounded-none" />
            <Skeleton className="h-3 w-full rounded-none" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function DownloadDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const query = useDownloadBySlug(slug);

  usePageTitle(query.data?.title ?? "Release");

  if (!isSupabaseConfigured) {
    return (
      <div className="container-page py-12">
        <ConfigNotice />
      </div>
    );
  }

  if (query.isPending) {
    return <DetailSkeleton />;
  }

  if (query.isError) {
    return (
      <div className="container-page py-14">
        <ErrorState
          title="This release could not be loaded"
          description="The vault did not answer. Retry in a moment."
          onRetry={() => void query.refetch()}
        />
      </div>
    );
  }

  if (!query.data) {
    return (
      <div className="container-page py-14">
        <EmptyState
          icon={PackageOpen}
          title="Release not found"
          description="It may have been unpublished or the link is wrong."
          action={
            <Button asChild variant="secondary" size="sm">
              <Link to="/browse">
                <ArrowLeft />
                Back to browse
              </Link>
            </Button>
          }
        />
      </div>
    );
  }

  return <DownloadBody download={query.data} />;
}
