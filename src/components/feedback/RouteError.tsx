"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Home } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { isApiError, sanitizeRequestId } from "@/lib/api/errors";
import { logError } from "@/lib/logging/safe-log";
import { ApiErrorState } from "./ApiErrorState";
import { ErrorState } from "./ErrorState";

/**
 * Body of every route-level `error.tsx`. Shows a localized apology, a retry
 * (`reset`) and a way home. The only technical detail on screen is Next's
 * `digest` (an opaque hash the server also logs), shown as a reference to
 * quote to support: never the exception message or stack.
 */
export function RouteError({
  error,
  reset,
  fullScreen = false,
}: {
  error: Error & { digest?: string };
  reset: () => void;
  fullScreen?: boolean;
}) {
  const t = useTranslations();

  useEffect(() => {
    logError("route-error", error, { digest: error.digest });
  }, [error]);

  const wrapper = fullScreen ? "min-h-dvh px-4" : "min-h-[60vh]";

  return (
    <div className={`flex items-center justify-center ${wrapper}`}>
      {isApiError(error) ? (
        <ApiErrorState error={error} onRetry={reset} />
      ) : (
        <ErrorState
          title={t("errors.routeTitle")}
          description={t("errors.routeBody")}
          reference={sanitizeRequestId(error.digest)}
          referenceLabel={t("errors.referenceLabel")}
          retryLabel={t("common.retry")}
          onRetry={reset}
          actions={
            <Button asChild variant="ghost" size="sm">
              <Link href="/">
                <Home className="size-4" aria-hidden="true" />
                {t("nav.home")}
              </Link>
            </Button>
          }
        />
      )}
    </div>
  );
}
