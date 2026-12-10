import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePageTitle } from "@/lib/use-page-title";

export function NotFoundPage() {
  usePageTitle("Page not found");

  return (
    <section className="container-page flex flex-col items-center py-24 text-center sm:py-32">
      <p className="font-mono text-[64px] font-medium leading-none tracking-tight text-white/10 sm:text-[88px]">
        404
      </p>
      <h1 className="mt-4 text-2xl font-semibold tracking-tight text-ink">
        This shelf does not exist
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        The page may have moved, or the release was renamed. The catalogue is one click away.
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link to="/browse">
            <Compass />
            Browse releases
          </Link>
        </Button>
        <Button asChild variant="secondary">
          <Link to="/">
            <ArrowLeft />
            Back home
          </Link>
        </Button>
      </div>
    </section>
  );
}
