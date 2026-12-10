import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function Mark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-8", className)}
      role="img"
      aria-label="ModVault mark"
    >
      <rect width="32" height="32" rx="8" fill="var(--color-accent)" />
      <path d="M9.5 11.6 16 8.2l6.5 3.4-6.5 3.4-6.5-3.4Z" fill="#0b0b0c" />
      <path
        d="m9.5 16.3 6.5 3.4 6.5-3.4"
        fill="none"
        stroke="#0b0b0c"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="m9.5 20.7 6.5 3.4 6.5-3.4"
        fill="none"
        stroke="#0b0b0c"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Brand({ className, to = "/" }: { className?: string; to?: string }) {
  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-2.5 rounded-md text-ink transition-opacity hover:opacity-90",
        className,
      )}
      aria-label="ModVault home"
    >
      <Mark className="size-8" />
      <span className="text-[15px] font-semibold tracking-tight">ModVault</span>
    </Link>
  );
}
