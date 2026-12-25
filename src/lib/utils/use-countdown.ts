"use client";

import { useEffect, useState } from "react";

/**
 * Counts whole seconds down to zero, once per second. `start` changes restart
 * it (a fresh 429 with a new Retry-After). Returns 0 when idle.
 */
export function useCountdown(start: number | undefined): number {
  const [state, setState] = useState<{ start: number | undefined; remaining: number }>({
    start,
    remaining: start ?? 0,
  });
  // Restart during render when `start` changes (no effect needed for the reset).
  if (state.start !== start) {
    setState({ start, remaining: start ?? 0 });
  }

  useEffect(() => {
    if (state.remaining <= 0) return;
    const timer = setTimeout(
      () => setState((current) => ({ ...current, remaining: Math.max(0, current.remaining - 1) })),
      1000,
    );
    return () => clearTimeout(timer);
  }, [state.remaining]);

  return state.remaining;
}
