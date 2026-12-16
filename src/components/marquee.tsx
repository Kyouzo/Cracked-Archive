import { useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/motion";
import { cn } from "@/lib/utils";

function MarqueeRun({ items, duplicate = false }: { items: string[]; duplicate?: boolean }) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={duplicate || undefined}>
      {items.map((item, index) => (
        <span key={`${item}-${index}`} className="flex items-center">
          <span className="px-6 font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-muted sm:px-8">
            {item}
          </span>
          <span className="inline-block size-1.5 rotate-45 bg-accent" aria-hidden="true" />
        </span>
      ))}
    </div>
  );
}

export function Marquee({ items, className }: { items: string[]; className?: string }) {
  const trackRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tween = gsap.to(track, {
        xPercent: -50,
        duration: 38,
        ease: "none",
        repeat: -1,
      });
      return () => {
        tween.kill();
      };
    });

    return () => mm.revert();
  }, []);

  return (
    <div className={cn("overflow-hidden border-y border-line bg-surface/60 py-3.5", className)}>
      <div ref={trackRef} className="flex w-max">
        <MarqueeRun items={items} />
        <MarqueeRun items={items} duplicate />
      </div>
    </div>
  );
}
