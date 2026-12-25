"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, Eye, NotebookPen, PartyPopper } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { ApiErrorText, useRateLimitWait } from "@/components/feedback/ApiErrorText";
import { EmptyState } from "@/components/feedback/EmptyState";
import { useToast } from "@/components/feedback/Toast";
import { isApiError } from "@/lib/api/errors";
import type { ReviewQueueItem, ReviewResult } from "@/types/domain";
import { useRefreshMistakes, useReviewItem } from "./hooks/useMistakes";
import {
  REVIEW_RESULTS,
  addToTally,
  emptyTally,
  queueItemKey,
  reviewOutcome,
  sessionPercent,
} from "./schedule";
import { useIntervalText } from "./useNextReviewText";

const RESULT_VARIANT: Record<ReviewResult, "destructive" | "outline" | "primary"> = {
  again: "destructive",
  hard: "outline",
  good: "primary",
  easy: "outline",
};

function ItemFace({ item, revealed }: { item: ReviewQueueItem; revealed: boolean }) {
  const t = useTranslations("mistakes.review");
  if (item.kind === "flashcard") {
    const { card, summary_title: title } = item.flashcard;
    return (
      <>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="info">{t("kindFlashcard")}</Badge>
          {title ? <Badge variant="neutral">{title}</Badge> : null}
        </div>
        <p dir="auto" className="text-lg leading-8 font-bold break-words text-[color:var(--color-ink)]">
          {card.front}
        </p>
        {revealed ? (
          <div className="rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] px-4 py-3">
            <p className="text-xs font-semibold text-[color:var(--color-ink-faint)]">
              {t("answer")}
            </p>
            <p dir="auto" className="leading-7 break-words font-semibold text-[color:var(--color-success)]">
              {card.back}
            </p>
          </div>
        ) : null}
      </>
    );
  }
  const entry = item.mistake;
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="warning">{t("kindMistake")}</Badge>
        {entry.subject_name ? <Badge variant="neutral">{entry.subject_name}</Badge> : null}
        {entry.topic ? <Badge variant="neutral">{entry.topic}</Badge> : null}
      </div>
      <p dir="auto" className="text-lg leading-8 font-bold break-words text-[color:var(--color-ink)]">
        {entry.question_text}
      </p>
      {revealed ? (
        <dl className="flex flex-col gap-3 rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] px-4 py-3 text-sm">
          {entry.correct_answer_text ? (
            <div>
              <dt className="text-xs font-semibold text-[color:var(--color-ink-faint)]">
                {t("answer")}
              </dt>
              <dd dir="auto" className="leading-7 font-semibold text-[color:var(--color-success)]">
                {entry.correct_answer_text}
              </dd>
            </div>
          ) : null}
          {entry.student_answer_text ? (
            <div>
              <dt className="text-xs font-semibold text-[color:var(--color-ink-faint)]">
                {t("yourAnswer")}
              </dt>
              <dd dir="auto" className="text-[color:var(--color-ink)]">{entry.student_answer_text}</dd>
            </div>
          ) : null}
          {entry.explanation ? (
            <div>
              <dt className="text-xs font-semibold text-[color:var(--color-ink-faint)]">
                {t("explanation")}
              </dt>
              <dd dir="auto" className="leading-6 text-[color:var(--color-ink-soft)]">{entry.explanation}</dd>
            </div>
          ) : null}
          {!entry.correct_answer_text && !entry.student_answer_text && !entry.explanation ? (
            <p className="text-[color:var(--color-ink-soft)]">{t("noAnswerSaved")}</p>
          ) : null}
        </dl>
      ) : null}
    </>
  );
}

/**
 * One item at a time. The queue is a snapshot taken when the session starts
 * (`initialItems`): answering never re-fetches it under the student's feet.
 * Notebook lists and the Home count refresh once, when the session ends.
 */
export function ReviewSession({ initialItems }: { initialItems: ReviewQueueItem[] }) {
  const t = useTranslations("mistakes.review");
  const { toast } = useToast();
  const intervalText = useIntervalText();
  const refresh = useRefreshMistakes();
  const review = useReviewItem();
  const [items] = useState(initialItems);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [tally, setTally] = useState(() => emptyTally(initialItems.length));
  // Two quick taps both run before the buttons re-render disabled.
  const answering = useRef(false);
  const wait = useRateLimitWait(review.error);

  const finished = index >= items.length;
  useEffect(() => {
    if (finished && items.length > 0) void refresh();
    // refresh is a fresh closure each render; run once when the session ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  if (items.length === 0) {
    return (
      <EmptyState
        icon={<CheckCircle2 className="size-6" aria-hidden="true" />}
        title={t("nothingTitle")}
        description={t("nothingBody")}
        action={
          <Button asChild>
            <Link href="/mistakes">{t("backToNotebook")}</Link>
          </Button>
        }
      />
    );
  }

  if (finished) {
    return (
      <Card className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-[color:var(--color-success-bg)] text-[color:var(--color-success)]">
          <PartyPopper className="size-7" aria-hidden="true" />
        </span>
        <h2 className="text-xl font-bold text-[color:var(--color-ink)]">{t("doneTitle")}</h2>
        <p className="max-w-sm text-sm text-[color:var(--color-ink-soft)]">
          {t("doneBody", {
            reviewed: tally.reviewed,
            remembered: tally.remembered,
            forgotten: tally.forgotten,
          })}
        </p>
        <Button asChild className="mt-2">
          <Link href="/mistakes">
            <NotebookPen className="size-4" aria-hidden="true" />
            {t("backToNotebook")}
          </Link>
        </Button>
      </Card>
    );
  }

  const item = items[index];
  const box = item.kind === "mistake" ? item.mistake.box : 0;

  const advance = (result: ReviewResult | null) => {
    if (result) setTally((current) => addToTally(current, result));
    setRevealed(false);
    setIndex((current) => current + 1);
    review.reset();
  };

  const answer = (result: ReviewResult) => {
    if (answering.current || review.isPending || wait > 0) return;
    answering.current = true;
    review.mutate(
      { item, result },
      {
        onSuccess: () => {
          if (item.kind === "mistake" && reviewOutcome(item.mistake.box, result).mastered) {
            toast({ title: t("masteredNow"), variant: "success" });
          }
          advance(result);
        },
        onError: (error) => {
          // 409: the item was mastered elsewhere meanwhile. Not the student's fault: move on.
          if (isApiError(error) && error.status === 409) {
            toast({ title: t("alreadyMastered"), variant: "info" });
            advance(null);
          }
        },
        onSettled: () => {
          answering.current = false;
        },
      },
    );
  };

  const labelByResult: Record<ReviewResult, string> = {
    again: t("again"),
    hard: t("hard"),
    good: t("good"),
    easy: t("easy"),
  };

  return (
    <div className="flex flex-col gap-4">
      <Progress
        value={tally.reviewed}
        max={tally.total}
        label={t("progress", { current: index + 1, total: items.length })}
      />
      <span className="sr-only" aria-live="polite">
        {sessionPercent(tally)}%
      </span>
      <Card key={queueItemKey(item)} className="flex flex-col gap-4 p-5 sm:p-6">
        <ItemFace item={item} revealed={revealed} />
      </Card>

      {revealed ? (
        <>
          <p className="text-sm font-semibold text-[color:var(--color-ink)]">{t("howWasIt")}</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {REVIEW_RESULTS.map((result) => {
              const outcome = reviewOutcome(box, result, item.kind === "mistake");
              return (
                <Button
                  key={result}
                  variant={RESULT_VARIANT[result]}
                  className="h-auto min-h-14 flex-col gap-0.5 py-2"
                  disabled={review.isPending || wait > 0}
                  onClick={() => answer(result)}
                >
                  <span>{labelByResult[result]}</span>
                  <span className="text-[0.7rem] font-normal opacity-80">
                    {outcome.mastered ? t("willMaster") : intervalText(outcome.days)}
                  </span>
                </Button>
              );
            })}
          </div>
          {review.isError && !(isApiError(review.error) && review.error.status === 409) ? (
            <ApiErrorText error={review.error} />
          ) : null}
        </>
      ) : (
        <Button className="self-start" onClick={() => setRevealed(true)}>
          <Eye className="size-4" aria-hidden="true" />
          {t("showAnswer")}
        </Button>
      )}
    </div>
  );
}
