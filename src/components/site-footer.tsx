import { Link } from "react-router-dom";
import { Brand } from "@/components/brand";

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-line">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Brand />
          <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted">
            A curated vault for game mods, injectors and tools. Every release is versioned and
            delivered through expiring links.
          </p>
        </div>

        <div>
          <p className="label-mono">Explore</p>
          <ul className="mt-4 space-y-2.5 text-[13px]">
            <li>
              <Link to="/browse" className="text-muted transition-colors hover:text-ink">
                All releases
              </Link>
            </li>
            <li>
              <Link
                to="/browse?sort=popular"
                className="text-muted transition-colors hover:text-ink"
              >
                Most downloaded
              </Link>
            </li>
            <li>
              <Link
                to="/browse?sort=updated"
                className="text-muted transition-colors hover:text-ink"
              >
                Recently updated
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="label-mono">Vault</p>
          <ul className="mt-4 space-y-2.5 text-[13px]">
            <li>
              <Link to="/login" className="text-muted transition-colors hover:text-ink">
                Admin sign in
              </Link>
            </li>
            <li>
              <span className="text-faint">No public registration</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="container-page flex flex-col gap-2 py-5 font-mono text-[11px] text-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} ModVault. All rights reserved.</p>
          <p>Files delivered through short-lived signed URLs.</p>
        </div>
      </div>
    </footer>
  );
}
