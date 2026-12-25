"use client";

import { useTranslations } from "next-intl";
import { nextReviewLabel } from "./schedule";

/** "Today" / "Tomorrow" / "In 3 days" / "Overdue by 2 days" for a mistake's next review. */
export function useNextReviewText() {
  const t = useTranslations("mistakes.when");
  return (nextReviewAt: string, now: Date = new Date()): string => {
    const label = nextReviewLabel(nextReviewAt, now);
    if (!label) return "";
    switch (label.kind) {
      case "today":
        return t("today");
      case "tomorrow":
        return t("tomorrow");
      case "inDays":
        return t("inDays", { days: label.days });
      case "overdue":
        return t("overdue", { days: label.days });
    }
  };
}

/** "after 4 days" for the review buttons: when the item will come back. */
export function useIntervalText() {
  const t = useTranslations("mistakes.when");
  return (days: number): string => (days === 1 ? t("afterOneDay") : t("afterDays", { days }));
}
