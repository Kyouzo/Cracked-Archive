import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  CheckCircle2,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { PageHeader } from "@/components/admin/page-header";
import { Pagination } from "@/components/pagination";
import { StatusBadge } from "@/components/status-badges";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { downloadToInput } from "@/lib/download-input";
import { errorMessage } from "@/lib/errors";
import { formatCount, formatDate, mediaUrl } from "@/lib/format";
import {
  ADMIN_PAGE_SIZE,
  deleteDownload,
  invalidateDownloadQueries,
  updateDownload,
  useAdminDownloads,
  useCategoryStats,
  type AdminDownloadFilters,
} from "@/lib/queries";
import { usePageTitle } from "@/lib/use-page-title";
import type { DownloadStatus, DownloadWithCategory } from "@/types/models";

type StatusFilter = AdminDownloadFilters["status"];

export function AdminDownloadsPage() {
  usePageTitle("Releases");

  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const categories = useCategoryStats();

  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<AdminDownloadFilters>({
    q: "",
    status: "all",
    category: "",
    page: 1,
  });
  const [pendingDelete, setPendingDelete] = useState<DownloadWithCategory | null>(null);

  const downloads = useAdminDownloads(filters, true);

  const statusMutation = useMutation({
    mutationFn: ({
      download,
      status,
    }: {
      download: DownloadWithCategory;
      status: DownloadStatus;
    }) => updateDownload(download.id, { ...downloadToInput(download), status }),
    onSuccess: (_data, variables) => {
      invalidateDownloadQueries(queryClient);
      toast.success(
        variables.status === "published"
          ? "Release published."
          : variables.status === "archived"
            ? "Release archived."
            : "Release moved to draft.",
      );
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: (download: DownloadWithCategory) => deleteDownload(download.id),
    onSuccess: () => {
      invalidateDownloadQueries(queryClient);
      toast.success("Release deleted.");
      setPendingDelete(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function applyFilters(patch: Partial<AdminDownloadFilters>) {
    setFilters((current) => ({ ...current, ...patch, page: patch.page ?? 1 }));
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    applyFilters({ q: search.trim() });
  }

  const isFiltered =
    filters.q.length > 0 || filters.status !== "all" || filters.category.length > 0;

  function resetFilters() {
    setSearch("");
    setFilters({ q: "", status: "all", category: "", page: 1 });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        label="Catalogue"
        title="Releases"
        description="Search, publish, archive and edit every release in the vault."
        actions={
          <Button asChild>
            <Link to="/admin/downloads/new">
              <Plus />
              New release
            </Link>
          </Button>
        }
      />

      <div className="rounded-xl border border-line bg-surface p-3">
        <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
          <form onSubmit={handleSearch} className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title or game"
              aria-label="Search releases"
              className="pl-9"
            />
          </form>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:flex lg:items-center">
            <Button type="button" variant="secondary" onClick={() => applyFilters({ q: search.trim() })}>
              Search
            </Button>
            <Select
              value={filters.status}
              onChange={(event) => applyFilters({ status: event.target.value as StatusFilter })}
              aria-label="Filter by status"
              className="lg:w-36"
            >
              <option value="all">All statuses</option>
              <option value="published">Published</option>
              <option value="draft">Drafts</option>
              <option value="archived">Archived</option>
            </Select>
            <Select
              value={filters.category}
              onChange={(event) => applyFilters({ category: event.target.value })}
              aria-label="Filter by category"
              className="col-span-2 sm:col-span-1 lg:w-44"
            >
              <option value="">All categories</option>
              {(categories.data ?? []).map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
            {isFiltered && (
              <Button type="button" variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw />
                Reset
              </Button>
            )}
          </div>
        </div>
      </div>

      {downloads.isError ? (
        <ErrorState
          title="Releases could not be loaded"
          description="The admin API did not answer. Retry in a moment."
          onRetry={() => void downloads.refetch()}
        />
      ) : downloads.isPending ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} className="h-16 rounded-lg" />
          ))}
        </div>
      ) : downloads.data.downloads.length === 0 ? (
        <EmptyState
          icon={UploadCloud}
          title={isFiltered ? "No releases match those filters" : "No releases yet"}
          description={
            isFiltered
              ? "Adjust the search or clear the filters."
              : "Upload the first file, fill in the metadata and publish it."
          }
          action={
            isFiltered ? (
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                <RotateCcw />
                Reset filters
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link to="/admin/downloads/new">
                  <Plus />
                  New release
                </Link>
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-line bg-surface">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-white/[0.02] font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                    <th className="px-4 py-3 font-medium">Release</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 text-right font-medium">Downloads</th>
                    <th className="px-4 py-3 font-medium">Updated</th>
                    <th className="w-12 px-2 py-3" aria-label="Actions" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {downloads.data.downloads.map((download) => {
                    const cover = mediaUrl(download.thumbnail_key);
                    const busy =
                      statusMutation.isPending &&
                      statusMutation.variables?.download.id === download.id;

                    return (
                      <tr key={download.id} className="transition-colors hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className="flex size-9 shrink-0 overflow-hidden rounded-md border border-line bg-raised">
                              {cover ? (
                                <img src={cover} alt="" className="size-full object-cover" />
                              ) : (
                                <span className="flex size-full items-center justify-center">
                                  <UploadCloud className="size-3.5 text-white/15" />
                                </span>
                              )}
                            </span>
                            <span className="min-w-0">
                              <Link
                                to={`/admin/downloads/${download.id}`}
                                className="block truncate font-medium text-ink transition-colors hover:text-accent"
                              >
                                {download.title}
                              </Link>
                              <span className="block truncate font-mono text-[11px] text-faint">
                                {download.game_name || "General utility"} · v{download.version}
                              </span>
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted">
                          {download.category?.name ?? "Uncategorized"}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={download.status} />
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-[12px] text-muted">
                          {formatCount(download.download_count)}
                        </td>
                        <td className="px-4 py-3 font-mono text-[11px] text-faint">
                          {formatDate(download.updated_at)}
                        </td>
                        <td className="px-2 py-3">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                aria-label={`Actions for ${download.title}`}
                                disabled={busy}
                              >
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>{download.slug}</DropdownMenuLabel>
                              <DropdownMenuItem
                                onSelect={() => navigate(`/admin/downloads/${download.id}`)}
                              >
                                <Pencil />
                                Edit release
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              {download.status !== "published" && (
                                <DropdownMenuItem
                                  onSelect={() =>
                                    statusMutation.mutate({ download, status: "published" })
                                  }
                                >
                                  <CheckCircle2 />
                                  Publish
                                </DropdownMenuItem>
                              )}
                              {download.status !== "draft" && (
                                <DropdownMenuItem
                                  onSelect={() =>
                                    statusMutation.mutate({ download, status: "draft" })
                                  }
                                >
                                  <Pencil />
                                  Move to draft
                                </DropdownMenuItem>
                              )}
                              {download.status !== "archived" && (
                                <DropdownMenuItem
                                  onSelect={() =>
                                    statusMutation.mutate({ download, status: "archived" })
                                  }
                                >
                                  <Archive />
                                  Archive
                                </DropdownMenuItem>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                destructive
                                onSelect={() => setPendingDelete(download)}
                              >
                                <Trash2 />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <Pagination
            page={downloads.data.page}
            pageSize={downloads.data.pageSize || ADMIN_PAGE_SIZE}
            total={downloads.data.total}
            onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
          />
        </>
      )}

      <ConfirmDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete this release?"
        description={
          <>
            <span className="font-medium text-ink">{pendingDelete?.title}</span> and its stored
            file are removed permanently. This cannot be undone.
          </>
        }
        busy={deleteMutation.isPending}
        onConfirm={() => {
          if (pendingDelete) deleteMutation.mutate(pendingDelete);
        }}
      />
    </div>
  );
}
