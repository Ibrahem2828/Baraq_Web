"use client";

import { useEffect } from "react";
import { logError } from "@/lib/logging/safe-log";

/**
 * Catches errors thrown by the root layout itself (e.g. `[locale]/layout.tsx`
 * failing before `NextIntlClientProvider` mounts) — must render its own
 * `<html>`/`<body>` and cannot rely on global styles/theme or `next-intl`,
 * per the Next.js App Router contract for `global-error.tsx`.
 *
 * Because no locale is available here, the text is shown in Arabic and
 * English together. The exception message and stack are never rendered: only
 * Next's opaque `digest` is shown, as a reference to quote to support.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    logError("global-error", error, { digest: error.digest });
  }, [error]);

  const reference = error.digest && /^[A-Za-z0-9._-]{1,64}$/.test(error.digest) ? error.digest : null;

  return (
    <html lang="ar" dir="rtl">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "3rem", textAlign: "center" }}>
        <div role="alert">
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>عذراً، حدث خطأ ما</h1>
          <p style={{ color: "#666", marginTop: "0.5rem" }}>
            حدث خطأ من جانبنا. حاول مرة أخرى بعد قليل.
          </p>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 700, marginTop: "1.5rem" }} dir="ltr" lang="en">
            Sorry, something went wrong
          </h2>
          <p style={{ color: "#666", marginTop: "0.5rem" }} dir="ltr" lang="en">
            This is on our side. Please try again in a moment.
          </p>
          {reference ? (
            <p style={{ color: "#888", fontSize: "0.8rem", marginTop: "1rem" }}>
              <span dir="ltr">Ref: {reference}</span>
            </p>
          ) : null}
        </div>
        <button
          onClick={reset}
          style={{
            marginTop: "1.5rem",
            padding: "0.6rem 1.4rem",
            borderRadius: "999px",
            border: "none",
            background: "#E8A025",
            color: "#14172B",
            fontWeight: 600,
            cursor: "pointer",
          }}
        >
          حاول مرة أخرى / Try again
        </button>
      </body>
    </html>
  );
}
