"use client";

import { useTranslations } from "next-intl";
import { useApiError } from "@/lib/api/useApiErrorMessage";
import { useCountdown } from "@/lib/utils/use-countdown";

/**
 * Inline failure message for a form (under the fields, above the buttons).
 * Same resolver as `ApiErrorState`; pair it with `useRateLimitWait` to keep
 * the submit button disabled while a 429 wait elapses.
 */
export function ApiErrorText({ error, className }: { error: unknown; className?: string }) {
  const t = useTranslations();
  const resolve = useApiError();
  const resolved = resolve(error);
  const remaining = useCountdown(resolved.action === "wait" ? resolved.retryAfterSeconds : undefined);
  return (
    <p role="alert" className={className ?? "text-sm text-[color:var(--color-destructive)]"}>
      {resolved.message}
      {resolved.action === "wait" && remaining > 0 ? ` ${t("errors.retryIn", { seconds: remaining })}` : ""}
      {resolved.requestId ? (
        <span className="mt-0.5 block text-xs text-[color:var(--color-ink-faint)]">
          {t("errors.referenceLabel")}{" "}
          <bdi dir="ltr" className="font-mono select-all">
            {resolved.requestId}
          </bdi>
        </span>
      ) : null}
    </p>
  );
}

/** Seconds a form must keep its submit disabled after a 429 (0 when not throttled). */
export function useRateLimitWait(error: unknown): number {
  const resolve = useApiError();
  const resolved = error ? resolve(error) : null;
  return useCountdown(resolved?.action === "wait" ? resolved.retryAfterSeconds : undefined);
}
