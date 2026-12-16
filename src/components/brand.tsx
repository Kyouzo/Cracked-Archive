import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function Mark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      className={cn("size-8", className)}
      role="img"
      aria-label="ModVault mark"
    >
      <polygon points="0,0 26,0 36,10 36,36 0,36" fill="var(--color-accent)" />
      <path d="M9 9.5h4.7L18 20.3l4.3-10.8H27L19.6 28h-3.2L9 9.5Z" fill="var(--color-accent-ink)" />
    </svg>
  );
}

export function Brand({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link
      to={to}
      className={cn("group flex items-center gap-2.5 rounded-sm text-ink", className)}
      aria-label="ModVault home"
    >
      <Mark className="size-8 shrink-0 transition-transform duration-300 group-hover:-rotate-3" />
      <span className="font-expanded text-[16px] font-extrabold uppercase leading-none tracking-[-0.01em]">
        Mod<span className="text-accent">Vault</span>
      </span>
    </Link>
  );
}
