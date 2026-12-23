"use client";

import { useTranslations } from "next-intl";
import { CalendarClock } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/Card";
import { useIsClient } from "@/lib/utils/use-is-client";
import { useExams } from "./hooks/useExams";
import { daysUntil, examPhase, nextExam } from "./countdown";
import { ExamPhaseBadge, useDaysLabel } from "./ExamBadge";

/** Compact "next exam" card for Home. Renders nothing until the student has an upcoming exam. */
export function ExamCountdownCard() {
  const t = useTranslations("exams.next");
  const daysLabel = useDaysLabel();
  const mounted = useIsClient();
  const exams = useExams();
  const next = mounted && exams.data ? nextExam(exams.data.items) : undefined;
  if (!next) return null;
  const days = daysUntil(next.exam_date);

  return (
    <Link href="/exams" prefetch={false} className="block h-full rounded-[var(--radius-lg)]">
      <Card interactive className="flex h-full flex-wrap items-center gap-x-5 gap-y-3 p-4 sm:p-5">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] text-[color:var(--color-accent)]">
          <CalendarClock className="size-6" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-xs font-semibold text-[color:var(--color-ink-soft)]">{t("title")}</p>
          <p className="truncate text-base font-bold text-[color:var(--color-ink)]">{next.title}</p>
          <p className="text-sm font-semibold text-[color:var(--color-ink)]">{daysLabel(days)}</p>
        </div>
        <ExamPhaseBadge phase={examPhase(days)} />
      </Card>
    </Link>
  );
}
