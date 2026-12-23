"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils/cn";

/**
 * How long a panel may spin before it admits the wait is not normal.
 *
 * A read that times out spends the full `requestTimeoutMs` (20s) first, so
 * until now every one of these panels sat on an unchanging spinner for
 * twenty seconds and said nothing -- long enough for a student on a weak
 * connection to decide the app is broken. Twelve seconds is past any
 * ordinary slow load and still well inside that window, so the line lands
 * while it can still change what the reader does.
 */
const SLOW_AFTER_MS = 12_000;

/**
 * A spinner that says what it is doing, in the reader's language.
 *
 * The screen-reader text used to fall back to the string "Loading", so
 * every unlabelled usage -- six of them, including the route-level loading
 * UI and the join page's Suspense boundary -- announced English to an
 * Arabic reader. A spinner with no accessible name is worse than no
 * spinner: it is a status region that says nothing.
 */
export function LoadingState({ label, className }: { label?: string; className?: string }) {
  const t = useTranslations();
  const text = label ?? t("common.loading");
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      role="status"
      className={cn("flex flex-col items-center justify-center gap-3 py-14 text-center", className)}
    >
      <Loader2
        className="size-6 animate-spin text-[color:var(--color-accent-solid)]"
        aria-hidden="true"
      />
      {label ? <p className="text-sm text-[color:var(--color-ink-soft)]">{label}</p> : null}
      {isSlow ? (
        <p className="max-w-xs text-sm text-[color:var(--color-ink-soft)]">
          {t("common.loadingSlow")}
        </p>
      ) : null}
      <span className="sr-only">{text}</span>
    </div>
  );
}
