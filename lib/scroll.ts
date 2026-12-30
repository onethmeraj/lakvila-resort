import { useEffect, type RefObject } from "react";

/**
 * Writes how far a section has come into view to the CSS variable --p, from 0 to 1.
 * from and to are where the top of the section sits, as a share of the screen height.
 */
export function useScrollVar(ref: RefObject<HTMLElement | null>, from: number, to: number) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // --p is 1 in the stylesheet
    let queued = 0;
    const write = () => {
      queued = 0;
      const top = el.getBoundingClientRect().top / window.innerHeight;
      el.style.setProperty("--p", Math.min(1, Math.max(0, (from - top) / (from - to))).toFixed(4));
    };
    const onScroll = () => {
      queued ||= requestAnimationFrame(write);
    };
    write();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [ref, from, to]);
}
