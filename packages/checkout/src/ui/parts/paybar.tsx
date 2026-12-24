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
      // Payment's first control is within the screen: what stands above the button's place.
      const near = place.previousElementSibling?.getBoundingClientRect();
      const reached = !!near && near.top < window.innerHeight - box.height;
      setStuck(narrow.matches && !keyboard && reached && box.bottom > window.innerHeight);
    };
    measure();
    addEventListener("scroll", measure, { passive: true });
    addEventListener("resize", measure);
    visualViewport?.addEventListener("resize", measure);
    const watch = new ResizeObserver(measure);
    watch.observe(document.body);
    return () => {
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
