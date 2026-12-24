/**
 * The button's place. On a phone it holds to the bottom of the screen once payment is in view and
 * its own place is still below, unless the keyboard is up.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

export function PayBar({ children }: { children: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const narrow = matchMedia("(max-width: 879px)");
    const measure = () => {
      const place = slot.current;
      if (!place) return;
      const view = window.visualViewport;
      const keyboard = !!view && window.innerHeight - view.height > 150;
      const box = place.getBoundingClientRect();
      // What the button belongs to (payment) has come into the screen.
      const near = place.parentElement?.getBoundingClientRect();
      const reached = !!near && near.top < window.innerHeight - box.height;
      setStuck(narrow.matches && !keyboard && reached && box.bottom > window.innerHeight);
    };
    measure();
    // A focused field is never under the stuck bar, its fault neither.
    let frame = 0;
    const reveal = (event: FocusEvent) => {
      const at = event.target as Element;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const bar = slot.current?.firstElementChild;
        if (!slot.current?.hasAttribute("data-stuck") || !bar || bar.contains(at)) return;
        const under = (at.closest(".bsc-field, .bsc-card .f") ?? at).getBoundingClientRect().bottom - bar.getBoundingClientRect().top;
        if (under > -8) scrollBy(0, under + 8);
      });
    };
    addEventListener("focusin", reveal);
    addEventListener("scroll", measure, { passive: true });
    addEventListener("resize", measure);
    visualViewport?.addEventListener("resize", measure);
    const watch = new ResizeObserver(measure);
    watch.observe(document.body);
    return () => {
      removeEventListener("focusin", reveal);
      cancelAnimationFrame(frame);
      removeEventListener("scroll", measure);
      removeEventListener("resize", measure);
      visualViewport?.removeEventListener("resize", measure);
      watch.disconnect();
    };
  }, []);
  return (
    <div ref={slot} className="bsc-paybar" data-stuck={stuck ? "" : undefined} style={stuck ? { height: slot.current?.offsetHeight } : undefined}>
      <div>{children}</div>
    </div>
  );
}
