"use client";

import { useTranslations } from "next-intl";
import { resolveApiErrorMessage } from "./error-messages";

/**
 * Resolves any thrown value to a user-facing message.
 *
 * Prefers the backend's stable domain code (`file_size_limit_exceeded`,
 * `character_not_allowed`, …) so a predictable, actionable failure tells the
 * user what to do, and falls back to the normalized class before finally
 * reaching "unexpected error". Pages previously hardcoded
 * `t("errors.UNKNOWN")` for every failure, which is how a plan-limit
 * rejection reached the user as "حدث خطأ غير متوقع".
 *
 * Every screen must go through this shared path (or `resolveApiErrorMessage`)
 * rather than indexing `t(\`errors.${code}\`)` inline: an unmapped backend code
 * or missing key would throw during render.
 */
export function useApiErrorMessage() {
  const t = useTranslations();

  return function resolve(error: unknown): string {
    return resolveApiErrorMessage(error, t);
  };
}
