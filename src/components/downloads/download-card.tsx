import { Link } from "react-router-dom";
import { ArrowUpRight, Download } from "lucide-react";
import { categoryIcon } from "@/components/downloads/category-icon";
import { PlatformTag } from "@/components/status-badges";
import { formatBytes, formatCount, mediaUrl } from "@/lib/format";
import type { DownloadWithCategory } from "@/types/models";
import { cn } from "@/lib/utils";

export function DownloadCard({
  download,
  className,
  eager = false,
}: {
  download: DownloadWithCategory;
  className?: string;
  eager?: boolean;
}) {
  const Icon = categoryIcon(download.category?.slug);
  const cover = mediaUrl(download.thumbnail_key);

  return (
    <Link
      to={`/downloads/${download.slug}`}
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong",
        className,
      )}
    >
      <div className="relative aspect-[16/9] overflow-hidden border-b border-line bg-raised">
        {cover ? (
          <img
            src={cover}
            alt=""
            loading={eager ? "eager" : "lazy"}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-grid">
            <Icon className="size-10 text-white/10" aria-hidden="true" />
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <PlatformTag platform={download.platform} />
          {download.download_count > 0 && (
            <span className="inline-flex items-center gap-1 rounded border border-white/10 bg-black/55 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white/90 backdrop-blur">
              <Download className="size-3" aria-hidden="true" />
              {formatCount(download.download_count)}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="label-mono flex items-center gap-1.5">
          <Icon className="size-3.5" aria-hidden="true" />
          <span className="truncate">{download.category?.name ?? "Uncategorized"}</span>
        </div>

        <div className="mt-2 flex items-start justify-between gap-3">
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-tight text-ink transition-colors group-hover:text-accent">
            {download.title}
          </h3>
          <ArrowUpRight
            className="mt-0.5 size-4 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100"
            aria-hidden="true"
          />
        </div>

        <p className="mt-0.5 truncate text-[13px] text-faint">
          {download.game_name || "General utility"}
        </p>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">
          {download.description}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-2 border-t border-line pt-3 font-mono text-[11px] text-faint">
            <span className="truncate">v{download.version}</span>
            <span className="shrink-0">{formatBytes(download.file_size)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
