import type { ComponentType, ReactNode } from "react";
import { AlertCircle, Inbox, Loader2, TerminalSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-4 animate-spin", className)} aria-hidden="true" />;
}

export function PageLoader({ label = "Loading" }: { label?: string }) {
  return (
    <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-muted">
      <Spinner />
      <span>{label}…</span>
    </div>
  );
}

type IconComponent = ComponentType<{ className?: string }>;

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: {
  icon?: IconComponent;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-line px-6 py-16 text-center",
        className,
      )}
    >
      <div className="mb-4 flex size-11 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-faint">
        <Icon className="size-5" />
      </div>
      <h3 className="text-[15px] font-medium text-ink">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  description = "The request could not be completed. Try again in a moment.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-line bg-surface px-6 py-16 text-center"
    >
      <div className="mb-4 flex size-11 items-center justify-center rounded-lg border border-danger/20 bg-danger/5 text-danger">
        <AlertCircle className="size-5" />
      </div>
      <h3 className="text-[15px] font-medium text-ink">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted">{description}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function ConfigNotice({ className }: { className?: string }) {
  if (isSupabaseConfigured) return null;
  return (
    <div
      className={cn(
        "rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-5 sm:p-6",
        className,
      )}
    >
      <div className="flex gap-3.5">
        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-400/20 bg-amber-400/10 text-amber-300">
          <TerminalSquare className="size-4" />
        </div>
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-ink">Connect Supabase to load the vault</h2>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted">
            Copy <code className="font-mono text-[12px] text-ink">.env.example</code> to{" "}
            <code className="font-mono text-[12px] text-ink">.env</code>, fill in the project URL
            and anon key, then run the migration in{" "}
            <code className="font-mono text-[12px] text-ink">supabase/migrations</code>. The full
            checklist is in <code className="font-mono text-[12px] text-ink">README.md</code>.
          </p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-faint">
            <span>VITE_SUPABASE_URL</span>
            <span>VITE_SUPABASE_ANON_KEY</span>
          </div>
        </div>
      </div>
    </div>
  );
}
