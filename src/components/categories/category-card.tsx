import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { categoryIcon } from "@/components/downloads/category-icon";
import { formatCount } from "@/lib/format";
import type { CategoryStat } from "@/types/models";

export function CategoryCard({ category }: { category: CategoryStat }) {
  const Icon = categoryIcon(category.slug);

  return (
    <Link
      to={`/browse?category=${encodeURIComponent(category.slug)}`}
      className="group flex flex-col rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong"
    >
      <div className="flex items-start justify-between">
        <span className="flex size-10 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-muted transition-colors group-hover:border-accent/30 group-hover:text-accent">
          <Icon className="size-[18px]" aria-hidden="true" />
        </span>
        <ArrowUpRight
          className="size-4 text-faint opacity-0 transition-opacity group-hover:opacity-100"
          aria-hidden="true"
        />
      </div>

      <h3 className="mt-4 text-[15px] font-semibold tracking-tight text-ink">
        {category.name}
      </h3>
      <p className="mt-0.5 font-mono text-[11px] text-faint">
        {formatCount(category.download_count)}{" "}
        {category.download_count === 1 ? "release" : "releases"}
      </p>
      <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">
        {category.description || "Browse this corner of the vault."}
      </p>
    </Link>
  );
}
