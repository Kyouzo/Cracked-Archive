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

const DUTIES = [
  {
    index: "01",
    title: "Publish releases",
    description: "Draft, version and push builds live with file, notes and cover art.",
  },
  {
    index: "02",
    title: "Manage categories",
    description: "Keep the vault's corners tidy so every release files cleanly.",
  },
  {
    index: "03",
    title: "Upload assets",
    description: "Stream files to private storage and issue signed links on demand.",
  },
];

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
    <section className="container-page py-10 sm:py-16">
      <div className="grid overflow-hidden rounded-sm border border-line lg:grid-cols-[minmax(0,1fr)_460px]">
        <div className="relative hidden overflow-hidden border-r border-line bg-well p-10 lg:flex lg:flex-col lg:justify-between xl:p-12">
          <div aria-hidden="true" className="bg-grid-fine pointer-events-none absolute inset-0" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 top-1/3 size-[420px] rounded-full bg-accent/[0.12] blur-3xl"
          />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Mark className="size-9" />
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
                Control room
              </span>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
              Restricted · Staff only
            </span>
          </div>

          <div className="relative max-w-lg py-14">
            <p className="label-mono flex items-center gap-2.5">
              <span className="size-1.5 bg-accent" aria-hidden="true" />
              Vault administration
            </p>
            <h2 className="mt-5 font-condensed text-[clamp(3rem,5vw,4.5rem)] font-black uppercase leading-[0.85] tracking-[-0.008em] text-ink">
              Keep the shelves in order.
            </h2>
            <p className="mt-5 max-w-md text-[14px] leading-relaxed text-muted">
              One desk for every release in the vault — publish builds, sort categories and
              issue signed download links.
            </p>

            <ul className="mt-10 divide-y divide-line border-y border-line">
              {DUTIES.map((duty) => (
                <li key={duty.index} className="flex items-start gap-4 py-4">
                  <span className="mt-0.5 font-mono text-[11px] tabular-nums tracking-[0.12em] text-accent">
                    {duty.index}
                  </span>
                  <div>
                    <p className="font-condensed text-[19px] font-bold uppercase leading-none tracking-[0.01em] text-ink">
                      {duty.title}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                      {duty.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
            ModVault archive · authorised operators only
          </p>
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-10">
          <div className="mx-auto w-full max-w-sm">
            <div className="lg:hidden">
              <Mark className="size-9" />
            </div>

            <p className="label-mono mt-5 flex items-center gap-2.5 lg:mt-0">
              <span className="size-1.5 bg-accent" aria-hidden="true" />
              Restricted area
            </p>
            <h1 className="mt-3 font-condensed text-[2.6rem] font-black uppercase leading-[0.88] tracking-[-0.005em] text-ink">
              Admin sign in
            </h1>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              Administrator credentials only. There is no public registration.
            </p>

            {!isSupabaseConfigured ? (
              <ConfigNotice className="mt-8" />
            ) : (
              <form
                onSubmit={(event) => void handleSubmit(event)}
                className="mt-8 rounded-sm border border-line bg-surface p-5 sm:p-6"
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
                    className="mt-4 rounded-sm border border-danger/25 bg-danger/[0.06] px-3 py-2.5 text-[13px] leading-relaxed text-danger"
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

            <p className="mt-5 text-[11px] leading-relaxed text-faint">
              Sessions are handled by Supabase Auth. Access is verified again on every admin API
              call.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
