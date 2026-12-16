import type { FormEvent } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PLATFORM_LABELS, PLATFORMS } from "@/shared/schemas";
import type { BrowseSort } from "@/lib/queries";
import type { CategoryStat, Platform } from "@/types/models";
import { cn } from "@/lib/utils";

const SORT_LABELS: Record<BrowseSort, string> = {
  newest: "Newest first",
  popular: "Most downloaded",
  updated: "Recently updated",
  title: "Title A–Z",
};

export function BrowseFilters({
  search,
  onSearchChange,
  onSearchSubmit,
  category,
  onCategoryChange,
  platform,
  onPlatformChange,
  sort,
  onSortChange,
  categories,
  onReset,
  isFiltered,
  density = "comfortable",
  className,
}: {
  search: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  category: string;
  onCategoryChange: (value: string) => void;
  platform: Platform | "all";
  onPlatformChange: (value: Platform | "all") => void;
  sort: BrowseSort;
  onSortChange: (value: BrowseSort) => void;
  categories: CategoryStat[];
  onReset: () => void;
  isFiltered: boolean;
  /** compact sits inside the sticky header: fixed widths, h-9 controls */
  density?: "comfortable" | "compact";
  className?: string;
}) {
  const compact = density === "compact";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearchSubmit();
  }

  return (
    <form
      role="search"
      aria-label="Filter releases"
      onSubmit={handleSubmit}
      className={cn(
        compact
          ? "flex items-center gap-2"
          : "flex flex-col gap-3 rounded-sm border border-line bg-surface p-3 md:flex-row md:items-center",
        className,
      )}
    >
      <div
        className={cn(
          "relative",
          compact ? "w-52 shrink-0 lg:w-60" : "md:max-w-sm md:flex-1",
        )}
      >
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint"
          aria-hidden="true"
        />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by title or game"
          aria-label="Search by title or game"
          className={cn("pl-9 pr-9", compact && "h-9 text-[13px]")}
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-xs p-1 text-faint transition-colors hover:text-ink"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div
        className={cn(
          compact
            ? "flex items-center gap-2"
            : "grid grid-cols-2 gap-2 md:flex md:items-center",
        )}
      >
        <div className={compact ? "w-40 shrink-0" : "md:w-44"}>
          <Select
            value={category}
            onChange={(event) => onCategoryChange(event.target.value)}
            aria-label="Filter by category"
            className={cn(compact && "h-9 text-[13px]")}
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </Select>
        </div>

        <div className={compact ? "w-32 shrink-0" : "md:w-36"}>
          <Select
            value={platform}
            onChange={(event) => onPlatformChange(event.target.value as Platform | "all")}
            aria-label="Filter by platform"
            className={cn(compact && "h-9 text-[13px]")}
          >
            <option value="all">All platforms</option>
            {PLATFORMS.map((item) => (
              <option key={item} value={item}>
                {PLATFORM_LABELS[item]}
              </option>
            ))}
          </Select>
        </div>

        <div
          className={
            compact ? "w-44 shrink-0" : "col-span-2 md:col-span-1 md:w-40"
          }
        >
          <Select
            value={sort}
            onChange={(event) => onSortChange(event.target.value as BrowseSort)}
            aria-label="Sort releases"
            className={cn(compact && "h-9 text-[13px]")}
          >
            {(Object.keys(SORT_LABELS) as BrowseSort[]).map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </Select>
        </div>

        {isFiltered &&
          (compact ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onReset}
              aria-label="Reset filters"
              className="size-9 shrink-0 border border-line"
            >
              <SlidersHorizontal />
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onReset}
              className="col-span-2 sm:col-span-1"
            >
              <SlidersHorizontal />
              Reset
            </Button>
          ))}
      </div>
    </form>
  );
}
