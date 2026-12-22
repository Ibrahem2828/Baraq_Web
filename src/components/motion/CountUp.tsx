"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "next-intl";
import { useReducedMotion } from "./useReducedMotion";

/**
 * Animates a number toward its value by writing text straight to the DOM
 * (no React re-render per frame, no layout change: the digits are tabular and
 * the box keeps its width). Reduced motion shows the final value at once.
 */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const locale = useLocale();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const format = new Intl.NumberFormat(locale);
    if (reduced) {
      shown.current = value;
      node.textContent = format.format(value);
      return;
    }
    const from = shown.current;
    const start = performance.now();
    const duration = 700;
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      shown.current = Math.round(from + (value - from) * eased);
      node.textContent = format.format(shown.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, locale, reduced]);

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {new Intl.NumberFormat(locale).format(value)}
    </span>
  );
}
