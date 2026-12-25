"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { sessionExpiryTarget } from "@/lib/api/session-expiry";
import { useApiError } from "@/lib/api/useApiErrorMessage";
import { useCountdown } from "@/lib/utils/use-countdown";
import { ErrorState } from "./ErrorState";

/**
 * The shared "this request failed" block for lists and pages.
 *
 * What it shows and offers is decided by `describeApiError` (status class),
 * never by server text:
 *  - network/timeout/5xx/unknown: apology + Retry (+ reference for 5xx);
 *  - 401: sign in again (the global handler normally redirects first);
 *  - 403/404/validation/limits: the message only, no retry;
 *  - 429: the wait time, Retry disabled until it elapses.
 */
export function ApiErrorState({
  error,
  onRetry,
  title,
  className,
}: {
  error: unknown;
  onRetry?: () => void;
  /** Optional page-specific heading; the status message then becomes the description. */
  title?: string;
  className?: string;
}) {
  const t = useTranslations();
  const resolve = useApiError();
  const resolved = resolve(error);
  const remaining = useCountdown(resolved.action === "wait" ? resolved.retryAfterSeconds : undefined);
  const waiting = resolved.action === "wait" && remaining > 0;

  const description = waiting ? t("errors.retryIn", { seconds: remaining }) : undefined;

  return (
    <ErrorState
      className={className}
      title={title ?? resolved.message}
      description={title ? [resolved.message, description].filter(Boolean).join(" ") : description}
      reference={resolved.requestId}
      referenceLabel={t("errors.referenceLabel")}
      retryLabel={t("common.retry")}
      onRetry={resolved.retryable && onRetry ? onRetry : undefined}
      retryDisabled={waiting}
      actions={
        resolved.action === "login" ? (
          <Button
            size="sm"
            onClick={() => {
              const { href } = sessionExpiryTarget(window.location.pathname);
              window.location.assign(href ?? "/");
            }}
          >
            {t("errors.signIn")}
          </Button>
        ) : null
      }
    />
  );
}
