import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  LayoutDashboard,
  LogOut,
  Package,
  Tags,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean };

const NAV: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/downloads", label: "Releases", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: Tags },
];

function navClass(active: boolean): string {
  return cn(
    "flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
    active
      ? "bg-white/[0.06] text-ink"
      : "text-muted hover:bg-white/[0.04] hover:text-ink",
  );
}

export function AdminLayout() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();

  async function handleSignOut() {
    await signOut();
    toast.success("Signed out.");
    navigate("/");
  }

  return (
    <div className="min-h-svh">
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-md lg:hidden">
        <div className="flex h-14 items-center gap-3 px-4">
          <Brand to="/admin" />
          <nav className="ml-auto flex items-center gap-0.5" aria-label="Admin">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    "rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors",
                    isActive ? "bg-white/[0.06] text-ink" : "text-muted hover:text-ink",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Sign out"
            onClick={() => void handleSignOut()}
          >
            <LogOut />
          </Button>
        </div>
      </header>

      <div className="lg:flex">
        <aside className="hidden border-r border-line lg:sticky lg:top-0 lg:flex lg:h-svh lg:w-60 lg:shrink-0 lg:flex-col">
          <div className="border-b border-line p-5">
            <Brand to="/admin" />
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
              Admin console
            </p>
          </div>

          <nav className="flex-1 space-y-1 p-3" aria-label="Admin">
            {NAV.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => navClass(isActive)}
              >
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}

            <div className="pt-4">
              <Link
                to="/"
                className="flex items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-white/[0.04] hover:text-ink"
              >
                <ArrowUpRight className="size-4" aria-hidden="true" />
                View site
              </Link>
            </div>
          </nav>

          <div className="border-t border-line p-4">
            <p className="label-mono">Signed in</p>
            <p
              className="mt-1.5 truncate font-mono text-[11px] text-muted"
              title={profile?.username ?? undefined}
            >
              {profile?.username ?? "Administrator"}
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="mt-3 w-full justify-start px-2"
              onClick={() => void handleSignOut()}
            >
              <LogOut />
              Sign out
            </Button>
          </div>
        </aside>

        <main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
