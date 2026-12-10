import type { LucideIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  loading = false,
  className,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
  hint?: string;
  loading?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-line bg-surface p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="label-mono">{label}</p>
        <Icon className="size-4 text-faint" aria-hidden="true" />
      </div>
      {loading ? (
        <Skeleton className="mt-4 h-8 w-20" />
      ) : (
        <p className="mt-3 text-[26px] font-semibold leading-none tracking-tight text-ink">
          {value}
        </p>
      )}
      {hint && <p className="mt-2.5 text-[12px] leading-snug text-faint">{hint}</p>}
    </div>
  );
}
