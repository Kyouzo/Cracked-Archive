import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { parsePlatform, useCategoryStats, type BrowseSort } from "@/lib/queries";
import type { Platform } from "@/types/models";

const SORTS: BrowseSort[] = ["newest", "popular", "updated", "title"];

export function parseSort(value: string | null): BrowseSort {
  return value && (SORTS as string[]).includes(value) ? (value as BrowseSort) : "newest";
}

export function parsePage(value: string | null): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

/**
 * Browse filter state lives in the URL, so the header bar and the page body
 * both read and write the same source. Only one is ever visible at a time.
 */
export function useBrowseFilters() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q")?.trim() ?? "";
  const category = searchParams.get("category") ?? "";
  const platform = parsePlatform(searchParams.get("platform"));
  const sort = parseSort(searchParams.get("sort"));
  const page = parsePage(searchParams.get("page"));

  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);

  const categories = useCategoryStats();

  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(patch)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next);
  }

  function applySearch() {
    updateParams({ q: search.trim() || null, page: null });
  }

  function handleSearchChange(value: string) {
    setSearch(value);
    if (!value && q) updateParams({ q: null, page: null });
  }

  function handleReset() {
    setSearch("");
    setSearchParams({});
  }

  const isFiltered = Boolean(q || category || platform !== "all" || sort !== "newest");

  return {
    /** committed query from the URL; `search` is the live input value */
    q,
    page,
    search,
    onSearchChange: handleSearchChange,
    onSearchSubmit: applySearch,
    category,
    onCategoryChange: (value: string) => updateParams({ category: value || null, page: null }),
    platform,
    onPlatformChange: (value: Platform | "all") =>
      updateParams({ platform: value === "all" ? null : value, page: null }),
    sort,
    onSortChange: (value: BrowseSort) =>
      updateParams({ sort: value === "newest" ? null : value, page: null }),
    categories: categories.data ?? [],
    onReset: handleReset,
    isFiltered,
    updateParams,
  };
}
