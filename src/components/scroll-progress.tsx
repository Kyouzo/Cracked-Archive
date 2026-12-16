import { useEffect, useRef } from "react";
import { gsap } from "@/lib/motion";

/** Hairline accent bar at the very top of the viewport, scrubbed to page scroll. */
export function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(
        bar,
        { scaleX: 0 },
        {
          scaleX: 1,
          ease: "none",
          scrollTrigger: {
            start: 0,
            end: "max",
            scrub: 0.25,
          },
        },
      );
    });

    return () => mm.revert();
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden"
    >
      <div ref={barRef} className="h-full w-full origin-left scale-x-0 bg-accent" />
    </div>
  );
}
