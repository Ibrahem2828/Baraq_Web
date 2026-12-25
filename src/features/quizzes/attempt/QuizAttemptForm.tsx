"use client";

import { useTranslations } from "next-intl";
import type { QuizQuestion } from "@/types/domain";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";
import { Textarea } from "@/components/ui/Textarea";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ApiErrorText } from "@/components/feedback/ApiErrorText";
import { FadeIn } from "@/components/motion/FadeIn";
import { cn } from "@/lib/utils/cn";
import { formatSeconds, type LocalAnswer } from "./useQuizAttempt";

export interface QuizAttemptFormProps {
  quizTitle: string;
  questions: QuizQuestion[];
  questionIndex: number;
  answers: Record<number, LocalAnswer>;
  remainingSeconds: number | null;
  isSubmitting: boolean;
  /** `undefined` = no submit error; any other value (including `null`) renders the error text. */
  submitError: unknown;
  onSelectChoice: (questionId: number, choiceId: number) => void;
  onTextAnswerBlur: (questionId: number, value: string) => void;
  onPrevious: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

/**
 * In-progress quiz attempt: one question at a time with the countdown badge,
 * progress bar, answer controls and previous/next/submit buttons. Purely
 * presentational — all state and mutations come from `useQuizAttempt`.
 */
export function QuizAttemptForm({
  quizTitle,
  questions,
  questionIndex,
  answers,
  remainingSeconds,
  isSubmitting,
  submitError,
  onSelectChoice,
  onTextAnswerBlur,
  onPrevious,
  onNext,
  onSubmit,
}: QuizAttemptFormProps) {
  const t = useTranslations();
  const totalQuestions = questions.length;

  if (totalQuestions === 0) {
    return (
      <div>
        <PageHeader title={quizTitle} />
        <EmptyState
          title={t("emptyStates.generic.title")}
          description={t("emptyStates.generic.description")}
        />
      </div>
    );
  }

  const question = questions[questionIndex] ?? questions[0];
  const currentAnswer = answers[question.id] ?? {};
  const isLastQuestion = questionIndex === totalQuestions - 1;

  return (
    <div>
      <PageHeader
        title={quizTitle}
        actions={
          remainingSeconds !== null ? (
            <Badge variant={remainingSeconds < 60 ? "destructive" : "neutral"}>
              {formatSeconds(remainingSeconds)}
            </Badge>
          ) : undefined
        }
      />

      <Progress
        value={questionIndex + 1}
        max={totalQuestions}
        label={`${questionIndex + 1} / ${totalQuestions}`}
        className="mb-6"
      />

      <FadeIn key={question.id} preset="fade">
        <Card className="flex flex-col gap-5">
          <p className="text-base font-semibold text-[color:var(--color-ink)]">{question.text}</p>

          {question.question_type === "short_answer" ? (
            <Textarea
              defaultValue={currentAnswer.textAnswer ?? ""}
              onBlur={(event) => onTextAnswerBlur(question.id, event.target.value)}
            />
          ) : (
            <div role="radiogroup" className="flex flex-col gap-2" aria-label={question.text}>
              {question.choices.map((choice) => {
                const inputId = `question-${question.id}-choice-${choice.id}`;
                const checked = currentAnswer.selectedChoice === choice.id;
                return (
                  <label
                    key={choice.id}
                    htmlFor={inputId}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-[var(--radius-md)] border px-4 py-3 text-sm transition-colors",
                      checked
                        ? "border-[color:var(--color-accent-solid)] bg-[color:var(--color-accent-solid)]/10 text-[color:var(--color-ink)]"
                        : "border-[color:var(--color-border)] text-[color:var(--color-ink-soft)] hover:bg-[color:var(--color-bg-soft)]",
                    )}
                  >
                    <input
                      type="radio"
                      id={inputId}
                      name={`question-${question.id}`}
                      checked={checked}
                      onChange={() => onSelectChoice(question.id, choice.id)}
                      className="size-4 accent-[color:var(--color-accent-solid)]"
                    />
                    {choice.text}
                  </label>
                );
              })}
            </div>
          )}

          {submitError !== undefined ? <ApiErrorText error={submitError} /> : null}
          <div className="flex items-center justify-between gap-3">
            <Button variant="outline" onClick={onPrevious} disabled={questionIndex === 0}>
              {t("common.back")}
            </Button>
            {isLastQuestion ? (
              <Button onClick={onSubmit} loading={isSubmitting}>
                {t("quizzes.submit")}
              </Button>
            ) : (
              <Button onClick={onNext}>{t("common.next")}</Button>
            )}
          </div>
        </Card>
      </FadeIn>
    </div>
  );
}
