"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Logo } from "@/components/brand/Logo";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

/**
 * How long a route transition may sit on this fallback before we admit
 * something is wrong and offer a way out.
 *
 * `loading.tsx` is a Suspense fallback: React shows it until the segment's
 * payload arrives, and there is no timeout and no error path if that payload
 * never does (a dropped RSC request, a half-open socket, a backend that
 * accepts the connection and then goes quiet). Without this the student is
 * left on a spinner with no idea whether to wait or to reload — the single
 * worst screen to be stuck on, and the likeliest one on the intermittent
 * connections this app is built for. 12s is past any normal slow load, so
 * the notice never flashes on a merely patient one.
 */
const SLOW_AFTER_MS = 12_000;

type Scope = "route" | "section";

/**
 * Branded loading fallback. `route` fills the viewport (used before the app
 * shell exists); `section` fills the content column inside an already-drawn
 * shell, so its nav stays usable while it waits.
 */
export function LoadingScreen({ scope }: { scope: Scope }) {
  const t = useTranslations("common.loadingScreen");
  const tCommon = useTranslations("common");
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  const isRoute = scope === "route";
  const Wrapper = isRoute ? "main" : "div";

  return (
    <Wrapper
      role="status"
      className={cn(
        "flex flex-col items-center justify-center gap-6 px-6 text-center",
        isRoute ? "min-h-dvh bg-[color:var(--color-bg)]" : "min-h-[60vh]",
      )}
    >
      <div
        className={cn("relative flex items-center justify-center", isRoute ? "size-28" : "size-24")}
      >
        <span className="baraq-loader-orbit absolute inset-0 rounded-full border-2 border-[color:var(--color-accent-solid)]/20" />
        <span className="baraq-loader-orbit-reverse absolute inset-2 rounded-full border-2 border-transparent border-t-[color:var(--color-accent-solid)]" />
        <Logo className={cn("relative", isRoute ? "h-11" : "h-10")} />
      </div>

      <div className="space-y-1.5">
        <p className="font-semibold text-[color:var(--color-ink)]">
          {t(isRoute ? "routeTitle" : "sectionTitle")}
        </p>
        <p className="text-sm text-[color:var(--color-ink-soft)]">
          {t(isRoute ? "routeDescription" : "sectionDescription")}
        </p>
      </div>

      {isSlow ? (
        <div className="space-y-3">
          <p className="max-w-xs text-sm text-[color:var(--color-ink-soft)]">
            {tCommon("loadingSlow")}
          </p>
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
            {t("reload")}
          </Button>
        </div>
      ) : null}

      <span className="sr-only">{t("a11y")}</span>
    </Wrapper>
  );
}
