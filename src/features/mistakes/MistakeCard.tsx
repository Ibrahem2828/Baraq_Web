"use client";

import { useTranslations } from "next-intl";
import { CalendarClock, CheckCircle2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { IconButton } from "@/components/ui/IconButton";
import type { MistakeEntry } from "@/types/domain";
import { boxProgress, isDueToday } from "./schedule";
import { useNextReviewText } from "./useNextReviewText";

const CATEGORY_VARIANT = {
  not_understood: "warning",
  forgot: "info",
  rushed: "destructive",
  other: "neutral",
} as const;

/** The seven-step ladder: filled steps are consolidated boxes. */
function BoxLadder({ step, total, mastered }: { step: number; total: number; mastered: boolean }) {
  const t = useTranslations("mistakes.card");
  return (
    <div
      role="img"
      aria-label={mastered ? t("mastered") : t("level", { step, total })}
      className="flex items-center gap-1"
    >
      {Array.from({ length: total }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={
            index < step
              ? mastered
                ? "h-1.5 w-5 rounded-full bg-[color:var(--color-success)]"
                : "h-1.5 w-5 rounded-full bg-[color:var(--color-accent-solid)]"
              : "h-1.5 w-5 rounded-full bg-[color:var(--color-bg-soft)]"
          }
        />
      ))}
    </div>
  );
}

export function MistakeCard({
  entry,
  onDelete,
}: {
  entry: MistakeEntry;
  onDelete: (entry: MistakeEntry) => void;
}) {
  const t = useTranslations("mistakes");
  const nextReviewText = useNextReviewText();
  const progress = boxProgress(entry.box, entry.status);
  const due = entry.status === "active" && isDueToday(entry.next_review_at);
  const hasDetails = Boolean(
    entry.correct_answer_text || entry.student_answer_text || entry.explanation,
  );

  return (
    <li>
      <Card className="flex flex-col gap-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <p dir="auto" className="min-w-0 flex-1 text-base leading-7 font-semibold break-words text-[color:var(--color-ink)]">
            {entry.question_text}
          </p>
          <IconButton
            aria-label={t("card.delete")}
            title={t("card.delete")}
            variant="ghost"
            onClick={() => onDelete(entry)}
          >
            <Trash2 className="size-5" aria-hidden="true" />
          </IconButton>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={CATEGORY_VARIANT[entry.category]}>
            {t(`categories.${entry.category}`)}
          </Badge>
          {entry.subject_name ? <Badge variant="neutral">{entry.subject_name}</Badge> : null}
          {entry.topic ? <Badge variant="neutral">{entry.topic}</Badge> : null}
          {entry.status === "mastered" ? (
            <Badge variant="success">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              {t("card.mastered")}
            </Badge>
          ) : (
            <Badge variant={due ? "warning" : "neutral"}>
              <CalendarClock className="size-3.5" aria-hidden="true" />
              {t("card.nextReview")}: {nextReviewText(entry.next_review_at)}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[color:var(--color-ink-soft)]">
          <BoxLadder step={progress.step} total={progress.total} mastered={progress.mastered} />
          <span>
            {progress.mastered
              ? t("card.mastered")
              : t("card.level", { step: progress.step, total: progress.total })}
            {" · "}
            {t("card.reviewCount", { count: entry.review_count })}
          </span>
        </div>

        {hasDetails ? (
          <details className="group rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] px-3 py-2 text-sm">
            <summary className="cursor-pointer font-semibold text-[color:var(--color-ink)]">
              {t("card.showDetails")}
            </summary>
            <dl className="mt-2 flex flex-col gap-2">
              {entry.student_answer_text ? (
                <div>
                  <dt className="text-xs font-semibold text-[color:var(--color-ink-faint)]">
                    {t("card.yourAnswer")}
                  </dt>
                  <dd dir="auto" className="text-[color:var(--color-ink)]">{entry.student_answer_text}</dd>
                </div>
              ) : null}
              {entry.correct_answer_text ? (
                <div>
                  <dt className="text-xs font-semibold text-[color:var(--color-ink-faint)]">
                    {t("card.correctAnswer")}
                  </dt>
                  <dd dir="auto" className="font-semibold text-[color:var(--color-success)]">
                    {entry.correct_answer_text}
                  </dd>
                </div>
              ) : null}
              {entry.explanation ? (
                <div>
                  <dt className="text-xs font-semibold text-[color:var(--color-ink-faint)]">
                    {t("card.explanation")}
                  </dt>
                  <dd dir="auto" className="leading-6 text-[color:var(--color-ink-soft)]">
                    {entry.explanation}
                  </dd>
                </div>
              ) : null}
            </dl>
          </details>
        ) : null}
      </Card>
    </li>
  );
}
