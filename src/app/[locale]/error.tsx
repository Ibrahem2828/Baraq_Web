"use client";

import { RouteError } from "@/components/feedback/RouteError";

/** Last line of defence inside the locale layout (anything outside the (app)/(auth) groups). */
export default function LocaleError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <RouteError error={error} reset={reset} fullScreen />;
}
