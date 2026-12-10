import { useState, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileArchive,
  PackageOpen,
} from "lucide-react";
import { toast } from "sonner";
import { categoryIcon } from "@/components/downloads/category-icon";
import { StatusBadge, PlatformTag } from "@/components/status-badges";
import { ConfigNotice, EmptyState, ErrorState, Spinner } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { errorMessage } from "@/lib/errors";
import { formatBytes, formatCount, formatDate, mediaUrl } from "@/lib/format";
import { useDownloadBySlug, requestDownloadLink } from "@/lib/queries";
import { isSupabaseConfigured } from "@/lib/supabase";
import { usePageTitle } from "@/lib/use-page-title";
import { PLATFORM_LABELS } from "@/shared/schemas";
import type { DownloadWithCategory } from "@/types/models";
import { cn } from "@/lib/utils";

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
      <dt className="text-[12px] text-faint">{label}</dt>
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
  title,
  children,
  id,
}: {
  title: string;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line pt-8">
      <h2 className="label-mono">{title}</h2>
      <div className="mt-4">{children}</div>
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

  return (
    <article className="container-page py-8 sm:py-10">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 font-mono text-[11px] text-faint">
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

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-line bg-raised">
            {cover ? (
              <img src={cover} alt={`${download.title} cover`} className="size-full object-cover" />
            ) : (
              <div className="flex size-full items-center justify-center bg-grid">
                <Icon className="size-16 text-white/10" aria-hidden="true" />
              </div>
            )}
            <div className="absolute left-3 top-3 flex items-center gap-2">
              <PlatformTag platform={download.platform} />
              {download.status !== "published" && <StatusBadge status={download.status} />}
            </div>
          </div>

          <div className="mt-6">
            <div className="label-mono flex items-center gap-1.5">
              <Icon className="size-3.5" aria-hidden="true" />
              {download.category?.name ?? "Uncategorized"}
            </div>
            <h1 className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
              {download.title}
            </h1>
            <p className="mt-1.5 text-sm text-faint">
              {download.game_name || "General utility"} · v{download.version}
            </p>
          </div>

          <div className="mt-8 space-y-8">
            <Section title="About this release">
              <p className="prose-content">{download.description}</p>
            </Section>

            {shots.length > 0 && (
              <Section title="Screenshots">
                <div className="grid gap-3 sm:grid-cols-2">
                  {shots.map((url, index) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setShotIndex(index)}
                      className="group overflow-hidden rounded-lg border border-line transition-colors hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <img
                        src={url}
                        alt={`${download.title} screenshot ${index + 1}`}
                        loading="lazy"
                        className="aspect-video w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                      />
                    </button>
                  ))}
                </div>
              </Section>
            )}

            {download.installation_instructions.trim() && (
              <Section title="Installation">
                <div className="rounded-xl border border-line bg-surface p-5">
                  <p className="prose-content font-mono text-[13px]">
                    {download.installation_instructions}
                  </p>
                </div>
              </Section>
            )}

            {download.requirements.trim() && (
              <Section title="Requirements">
                <p className="prose-content">{download.requirements}</p>
              </Section>
            )}

            {download.changelog.trim() && (
              <Section title={`Changelog · v${download.version}`}>
                <p className="prose-content">{download.changelog}</p>
              </Section>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-line bg-surface">
            <div className="border-b border-line p-5">
              <p className="label-mono">Release file</p>
              <p className="mt-2 truncate font-mono text-[12px] text-muted" title={download.file_name}>
                {download.file_name}
              </p>
              <p className="mt-1 font-mono text-[11px] text-faint">
                {fileType(download.file_name)} · {formatBytes(download.file_size)}
              </p>

              <Button
                className="mt-4 w-full"
                size="lg"
                onClick={() => void handleDownload()}
                disabled={busy || download.status !== "published"}
              >
                {busy ? <Spinner /> : <Download />}
                {download.status === "published" ? "Download" : "Not published"}
              </Button>
              <p className="mt-2.5 text-center text-[11px] leading-relaxed text-faint">
                Signed link expires after two minutes.
              </p>
            </div>

            <dl className="divide-y divide-line px-5 py-2">
              <MetaRow label="Version" value={`v${download.version}`} mono />
              <MetaRow label="Platform" value={PLATFORM_LABELS[download.platform]} />
              <MetaRow label="Category" value={download.category?.name ?? "Uncategorized"} />
              <MetaRow label="Size" value={formatBytes(download.file_size)} mono />
              <MetaRow label="Downloads" value={formatCount(download.download_count)} mono />
              <MetaRow label="Updated" value={formatDate(download.updated_at)} />
            </dl>

            <div className="border-t border-line p-5">
              {download.source_url && (
                <>
                  <p className="label-mono">Source</p>
                  <a
                    href={download.source_url}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="mt-2 flex items-center justify-between gap-2 rounded-md border border-line bg-raised px-3 py-2 transition-colors hover:border-line-strong"
                  >
                    <span className="min-w-0 truncate font-mono text-[12px] text-muted">
                      {sourceHost(download.source_url)}
                    </span>
                    <ExternalLink className="size-3.5 shrink-0 text-faint" aria-hidden="true" />
                  </a>
                </>
              )}
              <div className="mt-4 flex items-start gap-2.5 text-[12px] leading-relaxed text-faint">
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
        <DialogContent className="max-w-5xl p-2 sm:p-3" hideClose={false}>
          <DialogTitle className="sr-only">Screenshots</DialogTitle>
          {activeShot && (
            <div className="relative">
              <img
                src={activeShot}
                alt={`${download.title} screenshot ${(shotIndex ?? 0) + 1}`}
                className="max-h-[80svh] w-full rounded-lg object-contain"
              />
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
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-white/10 bg-black/60 px-2.5 py-1 font-mono text-[11px] text-white/80 backdrop-blur">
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
    return (
      <div className="container-page py-10">
        <div className="animate-pulse space-y-6">
          <div className="h-3 w-48 rounded bg-white/5" />
          <div className="aspect-[16/9] w-full rounded-xl border border-line bg-surface" />
          <div className="h-8 w-2/3 rounded bg-white/5" />
          <div className="h-3 w-1/3 rounded bg-white/5" />
        </div>
      </div>
    );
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
