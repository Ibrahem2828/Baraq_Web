"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/Badge";
import type { ExamPhase } from "./countdown";

const VARIANT = {
  build: "info",
  consolidate: "accent",
  final: "warning",
  today: "destructive",
  finished: "neutral",
} as const;

export function ExamPhaseBadge({ phase }: { phase: ExamPhase }) {
  const t = useTranslations("exams.phase");
  return <Badge variant={VARIANT[phase]}>{t(phase)}</Badge>;
}

/** Days-left (or days-ago) line, shared by the exams page and the home card. */
export function useDaysLabel() {
  const t = useTranslations("exams");
  return (days: number) =>
    days >= 0 ? t("daysLeft", { days }) : t("daysAgo", { days: Math.abs(days) });
}
