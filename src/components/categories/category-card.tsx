import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { categoryIcon } from "@/components/downloads/category-icon";
import { formatCount } from "@/lib/format";
import type { CategoryStat } from "@/types/models";

export function CategoryCard({
  category,
  index,
}: {
  category: CategoryStat;
  index?: number;
}) {
  const Icon = categoryIcon(category.slug);
  const number = index !== undefined ? String(index + 1).padStart(2, "0") : null;

  return (
    <Link
      to={`/browse?category=${encodeURIComponent(category.slug)}`}
      className="group relative flex items-center gap-4 px-1 py-5 transition-colors hover:bg-white/[0.025] sm:gap-5 sm:px-4"
    >
      {number && (
        <span className="w-6 shrink-0 font-mono text-[11px] tabular-nums tracking-[0.12em] text-faint transition-colors group-hover:text-accent">
          {number}
        </span>
      )}
      <span className="flex size-10 shrink-0 items-center justify-center rounded-sm border border-line bg-well text-muted transition-colors group-hover:border-accent/40 group-hover:text-accent sm:size-11">
        <Icon className="size-[18px]" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        <h3 className="font-condensed text-[22px] font-bold uppercase leading-none tracking-[0.01em] text-ink transition-colors group-hover:text-accent sm:text-2xl">
          {category.name}
        </h3>
        <p className="mt-1.5 line-clamp-1 text-[13px] leading-relaxed text-muted">
          {category.description || "Browse this corner of the vault."}
        </p>
      </div>

      <span className="hidden shrink-0 font-mono text-[11px] uppercase tracking-[0.12em] text-faint sm:block">
        {formatCount(category.download_count)}{" "}
        {category.download_count === 1 ? "release" : "releases"}
      </span>
      <ArrowUpRight
        className="size-4 shrink-0 text-faint transition-[color,transform] duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent"
        aria-hidden="true"
      />
    </Link>
  );
}
