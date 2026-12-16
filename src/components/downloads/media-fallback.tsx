import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Archival plate shown whenever a media object is missing or the proxy fails.
 * Sized by its parent; always fills the frame.
 */
export function MediaFallback({
  icon: Icon,
  label = "No preview",
  className,
}: {
  icon: LucideIcon;
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex size-full items-center justify-center overflow-hidden bg-well",
        className,
      )}
    >
      <div aria-hidden="true" className="absolute inset-0 bg-grid-fine" />
      <div aria-hidden="true" className="absolute inset-0 bg-hatch opacity-60" />
      <div className="relative flex size-16 items-center justify-center border border-line-strong bg-canvas/85 text-accent shadow-[0_0_0_5px_rgba(11,11,12,0.55)]">
        <Icon className="size-7" aria-hidden="true" />
      </div>
      <span className="absolute bottom-2.5 right-2.5 font-mono text-[9px] uppercase tracking-[0.16em] text-faint">
        {label}
      </span>
    </div>
  );
}
