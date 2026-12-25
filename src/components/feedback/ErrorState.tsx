"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

export function ErrorState({
  title,
  description,
  retryLabel,
  onRetry,
  retryDisabled,
  reference,
  referenceLabel,
  actions,
  className,
}: {
  title: string;
  description?: string;
  retryLabel?: string;
  onRetry?: () => void;
  /** Keeps the retry button visible but inert (e.g. while a 429 wait elapses). */
  retryDisabled?: boolean;
  /** A support reference (request id). Rendered LTR so it can be read out and quoted. */
  reference?: string;
  /** The localized "Reference:" label that precedes `reference`. */
  referenceLabel?: string;
  /** Extra actions rendered after the retry button (sign in, back home, ...). */
  actions?: ReactNode;
  className?: string;
}) {
  const t = useTranslations();

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-destructive)]/20 bg-[color:var(--color-destructive-bg)] px-6 py-10 text-center",
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-[color:var(--color-destructive)]/15 text-[color:var(--color-destructive)]">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-[color:var(--color-ink)]">{title}</h2>
      {description ? (
        <p className="max-w-sm text-sm text-[color:var(--color-ink-soft)]">{description}</p>
      ) : null}
      {reference ? (
        <p className="text-xs text-[color:var(--color-ink-faint)]">
          {referenceLabel ? `${referenceLabel} ` : ""}
          <bdi dir="ltr" className="font-mono select-all">
            {reference}
          </bdi>
        </p>
      ) : null}
      {onRetry || actions ? (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {onRetry ? (
            <Button variant="outline" size="sm" onClick={onRetry} disabled={retryDisabled}>
              {retryLabel ?? t("common.retry")}
            </Button>
          ) : null}
          {actions}
        </div>
      ) : null}
    </div>
  );
}
