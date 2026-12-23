"use client";

import { useCallback } from "react";
import { useTranslations } from "next-intl";
import { describeApiError, type DescribedError } from "./error-messages";

/** A described failure plus the already-translated student-facing text. */
export interface ResolvedApiError extends DescribedError {
  message: string;
}

/**
 * The single error path for lists, forms and boundaries.
 *
 * Resolves any thrown value to localized text chosen by status/backend code
 * (`describeApiError`); the server's own words are never shown. A backend
 * code we have not mapped yet degrades to the class-level message, and a
 * non-ApiError degrades to "unexpected error" -- never to a crash and never to
 * an exception message.
 */
export function useApiError() {
  const t = useTranslations();

  return useCallback(
    (error: unknown): ResolvedApiError => {
      const described = describeApiError(error);
      let message: string;
      try {
        message = t(described.messageKey);
      } catch {
        try {
          // next-intl throws on a missing key: fall back to the class message.
          const classKey = `errors.${(error as { code?: string })?.code ?? "UNKNOWN"}`;
          message = t(classKey);
        } catch {
          message = t("errors.UNKNOWN");
        }
      }
      return { ...described, message };
    },
    [t],
  );
}

/** Back-compat: just the message string. */
export function useApiErrorMessage() {
  const resolve = useApiError();
  return useCallback((error: unknown): string => resolve(error).message, [resolve]);
}
