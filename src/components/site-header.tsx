import { useState, type FormEvent } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Search } from "lucide-react";
import { Brand } from "@/components/brand";
import { BrowseFilters } from "@/components/browse-filters";
import { ScrollProgress } from "@/components/scroll-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { useBrowseFilters } from "@/lib/use-browse-filters";

function navClass(active: boolean): string {
  return cn(
    "group relative inline-flex items-baseline gap-1.5 px-2 py-2 font-mono text-[10px] font-medium uppercase tracking-[0.12em] transition-colors sm:px-3 sm:text-[11px] sm:tracking-[0.14em]",
    active ? "text-ink" : "text-muted hover:text-ink",
  );
}

function navUnderline(active: boolean): string {
  return cn(
    "pointer-events-none absolute inset-x-2 -bottom-px h-px origin-left bg-accent transition-transform duration-300 sm:inset-x-3",
    active ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100",
  );
}

/** Compact filter bar that lives in the header on /browse (xl and up). */
function HeaderFilters() {
  const filters = useBrowseFilters();
  return <BrowseFilters {...filters} density="compact" className="w-full" />;
}

export function SiteHeader() {
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [search, setSearch] = useState("");

  // The browse page owns its own search field, so this one steps aside there.
  const pageOwnsSearch = pathname === "/browse";

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = search.trim();
    navigate(term ? `/browse?q=${encodeURIComponent(term)}` : "/browse");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-md">
      <ScrollProgress />
      <div className="container-page flex h-16 items-center gap-2 sm:gap-4">
        <Brand />

        <nav className="flex items-center sm:gap-0.5" aria-label="Main">
          <NavLink to="/browse" className={({ isActive }) => navClass(isActive)}>
            {({ isActive }) => (
              <>
                <span className="hidden text-[9px] tracking-[0.1em] text-faint lg:inline">01</span>
                <span>Browse</span>
                <span aria-hidden="true" className={navUnderline(isActive)} />
              </>
            )}
          </NavLink>
          <Link to="/browse?sort=popular" className={navClass(false)}>
            <span className="hidden text-[9px] tracking-[0.1em] text-faint lg:inline">02</span>
            <span>Popular</span>
            <span aria-hidden="true" className={navUnderline(false)} />
          </Link>
        </nav>

        {pageOwnsSearch && (
          <div className="hidden min-w-0 flex-1 xl:flex">
            <HeaderFilters />
          </div>
        )}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {!pageOwnsSearch && (
            <form onSubmit={handleSearch} role="search" className="relative hidden md:block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search releases"
                aria-label="Search releases"
                className="h-9 w-48 bg-well pl-9 text-[13px] lg:w-60"
              />
            </form>
          )}

          {!pageOwnsSearch && (
            <Button asChild variant="ghost" size="icon" className="md:hidden">
              <Link to="/browse" aria-label="Search releases">
                <Search />
              </Link>
            </Button>
          )}

          {isAdmin && (
            <Button asChild variant="secondary" size="sm">
              <Link to="/admin">
                <LayoutDashboard />
                <span className="hidden sm:inline">Admin</span>
              </Link>
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
