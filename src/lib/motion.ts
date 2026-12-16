import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export { gsap, ScrollTrigger };

/**
 * ScrollTrigger entrance for every `[data-reveal]` descendant. Runs inside
 * gsap.matchMedia so prefers-reduced-motion users get the static layout.
 */
export function useReveal<T extends HTMLElement>(dependencies: unknown[] = []) {
  const scope = useRef<T>(null);

  useLayoutEffect(() => {
    const root = scope.current;
    if (!root) return;

    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const items = gsap.utils.toArray<HTMLElement>("[data-reveal]", root);
      for (const item of items) {
        gsap.fromTo(
          item,
          { autoAlpha: 0, y: 26 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.85,
            ease: "power3.out",
            delay: Number(item.dataset.revealDelay ?? 0),
            scrollTrigger: {
              trigger: item,
              start: "top 90%",
              once: true,
            },
          },
        );
      }
    });

    return () => mm.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);

  return scope;
}
