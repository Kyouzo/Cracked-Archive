import { Link } from "react-router-dom";
import { Brand } from "@/components/brand";

const FOOTER_LINKS = [
  { to: "/browse", index: "01", label: "All releases" },
  { to: "/browse?sort=popular", index: "02", label: "Most downloaded" },
  { to: "/browse?sort=updated", index: "03", label: "Recently updated" },
];

const VAULT_LINKS = [
  { to: "/login", index: "01", label: "Admin sign in" },
  { to: "/browse?sort=title", index: "02", label: "Title A–Z" },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-line">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <Brand />
          <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-muted">
            A curated vault for game mods, injectors and tools. Every release is versioned and
            delivered through expiring links.
          </p>
          <p className="mt-5 inline-flex items-center gap-2 rounded-sm border border-line bg-surface px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
            <span className="size-1.5 bg-accent" aria-hidden="true" />
            Public archive — curated
          </p>
        </div>

        <div>
          <p className="label-mono">Explore</p>
          <ul className="mt-4 font-mono text-[11px] uppercase tracking-[0.1em]">
            {FOOTER_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="group flex items-center gap-3 border-b border-line py-2.5 text-[12px] normal-case tracking-normal text-muted transition-colors hover:text-ink"
                >
                  <span className="font-mono text-[10px] tracking-[0.12em] text-faint transition-colors group-hover:text-accent">
                    {link.index}
                  </span>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="label-mono">Vault</p>
          <ul className="mt-4 font-mono text-[11px] uppercase tracking-[0.1em]">
            {VAULT_LINKS.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  className="group flex items-center gap-3 border-b border-line py-2.5 text-[12px] normal-case tracking-normal text-muted transition-colors hover:text-ink"
                >
                  <span className="font-mono text-[10px] tracking-[0.12em] text-faint transition-colors group-hover:text-accent">
                    {link.index}
                  </span>
                  {link.label}
                </Link>
              </li>
            ))}
            <li className="py-2.5 text-[12px] normal-case tracking-normal text-faint">
              No public registration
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

      <div className="overflow-hidden border-t border-line" aria-hidden="true">
        <div className="container-page">
          <p className="-mb-[0.18em] select-none whitespace-nowrap pt-7 text-center font-condensed text-[min(18.5vw,16.5rem)] font-black uppercase leading-[0.78] tracking-[-0.01em] text-ink/[0.06]">
            ModVault
          </p>
        </div>
      </div>
    </footer>
  );
}
