import { useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { Mark } from "@/components/brand";
import { ConfigNotice, Spinner } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth";
import { errorMessage } from "@/lib/errors";
import { isSupabaseConfigured } from "@/lib/supabase";
import { usePageTitle } from "@/lib/use-page-title";

export function LoginPage() {
  usePageTitle("Admin sign in");

  const { isAdmin, signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (isSupabaseConfigured && isAdmin) {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      navigate(from, { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container-page flex justify-center py-14 sm:py-20">
      <div className="w-full max-w-sm">
        <div className="flex justify-center">
          <Mark className="size-10" />
        </div>

        <div className="mt-6 text-center">
          <p className="label-mono">Restricted area</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Admin sign in</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            Administrator credentials only. There is no public registration.
          </p>
        </div>

        {!isSupabaseConfigured ? (
          <ConfigNotice className="mt-8" />
        ) : (
          <form
            onSubmit={(event) => void handleSubmit(event)}
            className="mt-8 rounded-xl border border-line bg-surface p-6"
          >
            <div className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="admin@example.com"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="mt-2"
                />
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-md border border-danger/20 bg-danger/5 px-3 py-2 text-[13px] leading-relaxed text-danger"
              >
                {error}
              </p>
            )}

            <Button type="submit" className="mt-5 w-full" size="lg" disabled={busy}>
              {busy ? <Spinner /> : <LockKeyhole />}
              Sign in
            </Button>
          </form>
        )}

        <p className="mt-5 text-center text-[11px] leading-relaxed text-faint">
          Sessions are handled by Supabase Auth. Access is verified again on every admin API call.
        </p>
      </div>
    </section>
  );
}
