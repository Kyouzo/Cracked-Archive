import { useState, type FormEvent } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Search } from "lucide-react";
import { Brand } from "@/components/brand";
import { BrowseFilters } from "@/components/browse-filters";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { useBrowseFilters } from "@/lib/use-browse-filters";

function navClass(active: boolean): string {
  return cn(
    "rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
    active ? "text-ink" : "text-muted hover:text-ink",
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
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/80 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-4 sm:gap-6">
        <Brand />

        <nav className="hidden items-center gap-0.5 sm:flex" aria-label="Main">
          <NavLink to="/browse" className={({ isActive }) => navClass(isActive)}>
            Browse
          </NavLink>
          <Link to="/browse?sort=popular" className={navClass(false)}>
            Popular
          </Link>
        </nav>

        {pageOwnsSearch && (
          <div className="hidden min-w-0 flex-1 xl:flex">
            <HeaderFilters />
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          {!pageOwnsSearch && (
            <form onSubmit={handleSearch} role="search" className="relative hidden md:block">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search releases"
                aria-label="Search releases"
                className="h-9 w-52 bg-surface pl-9 text-[13px] lg:w-64"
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
