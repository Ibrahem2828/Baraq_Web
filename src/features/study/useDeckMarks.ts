"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { parseMarks, type CardMark } from "./deck";

const EVENT = "baraq:deck-marks";
const storageKey = (summaryId: number | string) => `baraq:deck:${summaryId}`;

function read(summaryId: number | string): string {
  try {
    return window.localStorage.getItem(storageKey(summaryId)) ?? "{}";
  } catch {
    return "{}";
  }
}

/**
 * Which cards the learner marked known or difficult, kept on this device so a
 * returning learner resumes where they stopped. Nothing is sent to the server.
 */
export function useDeckMarks(summaryId: number | string) {
  const subscribe = useCallback((notify: () => void) => {
    window.addEventListener("storage", notify);
    window.addEventListener(EVENT, notify);
    return () => {
      window.removeEventListener("storage", notify);
      window.removeEventListener(EVENT, notify);
    };
  }, []);
  const raw = useSyncExternalStore(
    subscribe,
    () => read(summaryId),
    () => "{}",
  );
  const marks = useMemo(() => parseMarks(raw), [raw]);

  const setMark = useCallback(
    (key: string, mark: CardMark | null) => {
      const next = { ...parseMarks(read(summaryId)) };
      if (mark) next[key] = mark;
      else delete next[key];
      try {
        window.localStorage.setItem(storageKey(summaryId), JSON.stringify(next));
      } catch {
        /* storage full or blocked: the marks simply stay for this view */
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [summaryId],
  );

  const reset = useCallback(() => {
    try {
      window.localStorage.removeItem(storageKey(summaryId));
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event(EVENT));
  }, [summaryId]);

  return { marks, setMark, reset };
}
