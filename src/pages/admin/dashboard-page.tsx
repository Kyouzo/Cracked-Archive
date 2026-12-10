import { Link } from "react-router-dom";
import {
  Archive,
  ArrowRight,
  Download,
  FolderKanban,
  Package,
  PencilLine,
  Plus,
  Tags,
  TrendingUp,
} from "lucide-react";
import { PageHeader } from "@/components/admin/page-header";
import { StatCard } from "@/components/admin/stat-card";
import { StatusBadge } from "@/components/status-badges";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount, formatDate, formatNumber, mediaUrl } from "@/lib/format";
import { useAdminDownloads, useAdminStats } from "@/lib/queries";
import { usePageTitle } from "@/lib/use-page-title";

export function AdminDashboardPage() {
  usePageTitle("Admin dashboard");

  const stats = useAdminStats(true);
  const recent = useAdminDownloads(
    { q: "", status: "all", category: "", page: 1 },
    true,
  );

  const recentRows = recent.data?.downloads.slice(0, 5) ?? [];

  return (
    <div className="space-y-8">
      <PageHeader
        label="Overview"
        title="Dashboard"
        description="Publishing state, download activity and the newest releases in the vault."
        actions={
          <Button asChild>
            <Link to="/admin/downloads/new">
              <Plus />
              New release
            </Link>
          </Button>
        }
      />

      {stats.isError ? (
        <ErrorState
          title="Stats could not be loaded"
          description="The admin API did not answer. Retry in a moment."
          onRetry={() => void stats.refetch()}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard
            label="Published"
            value={formatNumber(stats.data?.published ?? 0)}
            icon={Package}
            hint="Visible on the public catalogue"
            loading={stats.isPending}
          />
          <StatCard
            label="Drafts"
            value={formatNumber(stats.data?.drafts ?? 0)}
            icon={PencilLine}
            hint="Hidden until published"
            loading={stats.isPending}
          />
          <StatCard
            label="Archived"
            value={formatNumber(stats.data?.archived ?? 0)}
            icon={Archive}
            hint="Retired releases, kept for records"
            loading={stats.isPending}
          />
          <StatCard
            label="Total downloads"
            value={formatCount(stats.data?.total_downloads ?? 0)}
            icon={Download}
            hint="Successful signed-link downloads"
            loading={stats.isPending}
          />
          <StatCard
            label="Downloads · 7 days"
            value={formatCount(stats.data?.downloads_7d ?? 0)}
            icon={TrendingUp}
            hint="Based on recorded download events"
            loading={stats.isPending}
          />
          <StatCard
            label="Categories"
            value={formatNumber(stats.data?.categories ?? 0)}
            icon={FolderKanban}
            hint="Organise the catalogue"
            loading={stats.isPending}
          />
        </div>
      )}

      <section className="rounded-xl border border-line bg-surface">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <p className="label-mono">Recently updated</p>
            <h2 className="mt-1 text-[15px] font-semibold tracking-tight text-ink">
              Latest releases
            </h2>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/admin/downloads">
              All releases
              <ArrowRight />
            </Link>
          </Button>
        </div>

        {recent.isError ? (
          <div className="p-5">
            <ErrorState
              title="Releases could not be loaded"
              onRetry={() => void recent.refetch()}
            />
          </div>
        ) : recent.isPending ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} className="h-12 rounded-lg" />
            ))}
          </div>
        ) : recentRows.length === 0 ? (
          <div className="p-5">
            <EmptyState
              icon={Package}
              title="The vault is empty"
              description="Create the first release and publish it from the editor."
              action={
                <Button asChild size="sm">
                  <Link to="/admin/downloads/new">
                    <Plus />
                    New release
                  </Link>
                </Button>
              }
            />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {recentRows.map((download) => {
              const cover = mediaUrl(download.thumbnail_key);
              return (
                <li key={download.id}>
                  <Link
                    to={`/admin/downloads/${download.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-white/[0.02]"
                  >
                    <span className="flex size-10 shrink-0 overflow-hidden rounded-md border border-line bg-raised">
                      {cover ? (
                        <img src={cover} alt="" className="size-full object-cover" />
                      ) : (
                        <span className="flex size-full items-center justify-center">
                          <Package className="size-4 text-white/15" />
                        </span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">
                        {download.title}
                      </span>
                      <span className="block truncate font-mono text-[11px] text-faint">
                        {download.category?.name ?? "Uncategorized"} · v{download.version}
                      </span>
                    </span>
                    <StatusBadge status={download.status} />
                    <span className="hidden shrink-0 font-mono text-[11px] text-faint sm:block">
                      {formatDate(download.updated_at)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <Link
          to="/admin/downloads"
          className="group rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong"
        >
          <div className="flex items-center justify-between">
            <Package className="size-5 text-muted" aria-hidden="true" />
            <ArrowRight className="size-4 text-faint transition-transform group-hover:translate-x-0.5" />
          </div>
          <h3 className="mt-4 text-[15px] font-semibold text-ink">Manage releases</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Publish, archive, edit metadata and delete releases.
          </p>
        </Link>

        <Link
          to="/admin/categories"
          className="group rounded-xl border border-line bg-surface p-5 transition-colors hover:border-line-strong"
        >
          <div className="flex items-center justify-between">
            <Tags className="size-5 text-muted" aria-hidden="true" />
            <ArrowRight className="size-4 text-faint transition-transform group-hover:translate-x-0.5" />
          </div>
          <h3 className="mt-4 text-[15px] font-semibold text-ink">Manage categories</h3>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Keep the catalogue organised with clear category names and slugs.
          </p>
        </Link>
      </section>
    </div>
  );
}
