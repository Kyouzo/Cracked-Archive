import { Link } from "react-router-dom";
import { ArrowUpRight, Download } from "lucide-react";
import { categoryIcon } from "@/components/downloads/category-icon";
import { MediaFallback } from "@/components/downloads/media-fallback";
import { MediaImage } from "@/components/media-image";
import { PlatformTag } from "@/components/status-badges";
import { formatBytes, formatCount, mediaUrl } from "@/lib/format";
import type { DownloadWithCategory } from "@/types/models";
import { cn } from "@/lib/utils";

export function DownloadCard({
  download,
  index,
  className,
  eager = false,
}: {
  download: DownloadWithCategory;
  index?: number;
  className?: string;
  eager?: boolean;
}) {
  const Icon = categoryIcon(download.category?.slug);
  const cover = mediaUrl(download.thumbnail_key);
  const number = index !== undefined ? String(index + 1).padStart(2, "0") : null;

  return (
    <Link
      to={`/downloads/${download.slug}`}
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-sm border border-line bg-surface transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-line-strong",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 z-20 h-px origin-left scale-x-0 bg-accent transition-transform duration-500 group-hover:scale-x-100"
      />
      <div className="relative aspect-[16/9] overflow-hidden border-b border-line bg-well">
        <MediaImage
          src={cover}
          alt=""
          loading={eager ? "eager" : "lazy"}
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          fallback={<MediaFallback icon={Icon} />}
        />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <PlatformTag platform={download.platform} />
          {download.download_count > 0 && (
            <span className="inline-flex items-center gap-1 rounded-sm border border-ink/10 bg-black/65 px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-ink backdrop-blur-sm">
              <Download className="size-3" aria-hidden="true" />
              {formatCount(download.download_count)}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <span className="label-mono flex min-w-0 flex-1 items-center gap-1.5">
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{download.category?.name ?? "Uncategorized"}</span>
          </span>
          {number && (
            <span className="shrink-0 font-mono text-[10px] tabular-nums tracking-[0.14em] text-faint">
              {number}
            </span>
          )}
        </div>

        <div className="mt-3 flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 font-condensed text-[22px] font-bold uppercase leading-[0.98] tracking-[0.005em] text-ink transition-colors group-hover:text-accent">
            {download.title}
          </h3>
          <ArrowUpRight
            className="mt-0.5 size-4 shrink-0 text-faint transition-[color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
            aria-hidden="true"
          />
        </div>

        <p className="mt-1.5 truncate text-[12px] text-faint">
          {download.game_name || "General utility"}
        </p>
        <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-muted">
          {download.description}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-line pt-3 font-mono text-[11px] text-faint">
            <span className="truncate">v{download.version}</span>
            <span className="shrink-0 tabular-nums">{formatBytes(download.file_size)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
