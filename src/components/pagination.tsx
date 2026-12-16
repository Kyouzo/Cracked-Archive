import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PageItem = number | "ellipsis-start" | "ellipsis-end";

function buildPages(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const items: PageItem[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(pageCount - 1, page + 1);

  if (start > 2) items.push("ellipsis-start");
  for (let current = start; current <= end; current += 1) items.push(current);
  if (end < pageCount - 1) items.push("ellipsis-end");
  items.push(pageCount);

  return items;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  className,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
}) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (pageCount <= 1) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <nav
      aria-label="Pagination"
      className={cn(
        "flex flex-col items-center gap-4 border-t border-line pt-6 sm:flex-row sm:justify-between",
        className,
      )}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-faint">
        Showing {from}–{to} of {total}
      </p>

      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="size-8 border border-line hover:border-line-strong"
        >
          <ChevronLeft />
        </Button>

        {buildPages(page, pageCount).map((item) =>
          typeof item === "number" ? (
            <Button
              key={item}
              variant={item === page ? "primary" : "ghost"}
              size="icon"
              className="size-8 font-mono text-[12px] tabular-nums"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
            >
              {item}
            </Button>
          ) : (
            <span
              key={item}
              className="flex size-8 items-center justify-center font-mono text-[12px] text-faint"
              aria-hidden="true"
            >
              …
            </span>
          ),
        )}

        <Button
          variant="ghost"
          size="icon"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
          className="size-8 border border-line hover:border-line-strong"
        >
          <ChevronRight />
        </Button>
      </div>
    </nav>
  );
}
