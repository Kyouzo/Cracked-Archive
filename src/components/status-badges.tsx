import { Badge } from "@/components/ui/badge";
import type { DownloadStatus, Platform } from "@/types/models";
import { PLATFORM_LABELS, STATUS_LABELS } from "@/shared/schemas";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: DownloadStatus }) {
  const variant =
    status === "published" ? "success" : status === "draft" ? "warning" : "outline";
  return <Badge variant={variant}>{STATUS_LABELS[status]}</Badge>;
}

export function PlatformTag({
  platform,
  className,
}: {
  platform: Platform;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded border border-white/10 bg-black/55 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-white/90 backdrop-blur",
        className,
      )}
    >
      {PLATFORM_LABELS[platform]}
    </span>
  );
}
