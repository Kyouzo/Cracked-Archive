import type { FormEvent } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PLATFORM_LABELS, PLATFORMS } from "@/shared/schemas";
import type { BrowseSort } from "@/lib/queries";
import type { CategoryStat, Platform } from "@/types/models";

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
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSearchSubmit();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-line bg-surface p-3 lg:flex lg:items-center lg:gap-2"
    >
      <div className="relative flex-1">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
          aria-hidden="true"
        />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by title or game"
          aria-label="Search by title or game"
          className="pl-9 pr-9"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-faint transition-colors hover:text-ink"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:mt-0 lg:flex lg:items-center">
        <Select
          value={category}
          onChange={(event) => onCategoryChange(event.target.value)}
          aria-label="Filter by category"
          className="lg:w-40"
        >
          <option value="">All categories</option>
          {categories.map((item) => (
            <option key={item.id} value={item.slug}>
              {item.name}
            </option>
          ))}
        </Select>

        <Select
          value={platform}
          onChange={(event) => onPlatformChange(event.target.value as Platform | "all")}
          aria-label="Filter by platform"
          className="lg:w-40"
        >
          <option value="all">All platforms</option>
          {PLATFORMS.map((item) => (
            <option key={item} value={item}>
              {PLATFORM_LABELS[item]}
            </option>
          ))}
        </Select>

        <Select
          value={sort}
          onChange={(event) => onSortChange(event.target.value as BrowseSort)}
          aria-label="Sort releases"
          className="lg:w-44"
        >
          {(Object.keys(SORT_LABELS) as BrowseSort[]).map((key) => (
            <option key={key} value={key}>
              {SORT_LABELS[key]}
            </option>
          ))}
        </Select>

        {isFiltered && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            className="col-span-2 sm:col-span-1"
          >
            <SlidersHorizontal />
            Reset
          </Button>
        )}
      </div>
    </form>
  );
}
