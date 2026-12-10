import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { ConfigNotice, PageLoader } from "@/components/states";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase";

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { loading, profileLoading, session, isAdmin, signOut } = useAuth();
  const location = useLocation();

  if (!isSupabaseConfigured) {
    return (
      <div className="container-page py-14">
        <ConfigNotice />
      </div>
    );
  }

  if (loading || (session && profileLoading)) {
    return <PageLoader label="Checking access" />;
  }

  if (!session) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    );
  }

  if (!isAdmin) {
    return (
      <div className="container-page flex justify-center py-20">
        <div className="max-w-md rounded-xl border border-line bg-surface p-8 text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-lg border border-danger/20 bg-danger/5 text-danger">
            <ShieldAlert className="size-5" />
          </div>
          <h1 className="mt-4 text-lg font-semibold tracking-tight text-ink">
            No administrator access
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            You are signed in as{" "}
            <span className="font-mono text-[12px] text-ink">{session.user.email}</span>, but this
            account is not an administrator.
          </p>
          <Button
            variant="secondary"
            className="mt-6"
            onClick={() => void signOut()}
          >
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
