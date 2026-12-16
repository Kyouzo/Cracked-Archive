import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  label,
  title,
  description,
  actions,
  className,
}: {
  label?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        {label && <p className="label-mono">{label}</p>}
        <h1
          className={cn(
            "font-condensed text-[2rem] font-black uppercase leading-[0.9] tracking-[-0.005em] text-ink",
            label && "mt-2.5",
          )}
        >
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>
        )}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
