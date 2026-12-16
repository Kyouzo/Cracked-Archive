import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/lib/use-page-title";

export function NotFoundPage() {
  usePageTitle("Page not found");

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="bg-grid mask-fade-bottom pointer-events-none absolute inset-0 opacity-60"
      />

      <div className="container-page relative flex flex-col items-center py-20 text-center sm:py-28">
        <p
          aria-hidden="true"
          className="pointer-events-none select-none font-condensed text-[clamp(8rem,26vw,20rem)] font-black uppercase leading-[0.76] tracking-[-0.01em] text-ink/[0.07]"
        >
          404
        </p>

        <p className="label-mono -mt-2 inline-flex items-center gap-2.5 sm:mt-2">
          <span className="size-1.5 bg-accent" aria-hidden="true" />
          Missing shelf
        </p>
        <h1 className="mt-4 font-condensed text-[clamp(2.4rem,5.5vw,4rem)] font-black uppercase leading-[0.9] tracking-[-0.005em] text-ink">
          This shelf does not exist.
        </h1>
        <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted">
          The page may have moved, or the release was renamed. The catalogue is one click away.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link to="/browse">
              <Compass />
              Browse releases
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <Link to="/">
              <ArrowLeft />
              Back home
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
