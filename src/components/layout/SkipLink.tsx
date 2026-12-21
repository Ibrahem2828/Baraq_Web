"use client";

import { useTranslations } from "next-intl";

/** First tab stop: lets keyboard and screen-reader users jump past the navigation. */
export function SkipLink() {
  const t = useTranslations();
  return (
    <a href="#main-content" className="skip-link">
      {t("common.a11y.skipToContent")}
    </a>
  );
}
