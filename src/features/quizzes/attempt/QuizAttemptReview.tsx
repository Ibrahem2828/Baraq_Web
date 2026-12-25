"use client";

import { useTranslations } from "next-intl";
import type { QuizResult } from "@/types/domain";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FadeIn } from "@/components/motion/FadeIn";
import { ImportMistakesButton } from "@/features/mistakes/ImportMistakesButton";

export interface QuizAttemptReviewProps {
  attemptId: number;
  result: QuizResult;
  onBack: () => void;
}

/**
 * Submitted attempt: the graded score summary, AI recommendations, the
 * add-mistakes action when anything was wrong, and the per-question answer
 * review. The surrounding header / health notice are composed by the page.
 */
export function QuizAttemptReview({ attemptId, result, onBack }: QuizAttemptReviewProps) {
  const t = useTranslations();

  return (
    <FadeIn preset="slide-up">
      <Card className="flex flex-col gap-5">
        <div className="flex items-baseline gap-3">
          <span className="text-3xl font-bold text-[color:var(--color-ink)]">
            {Math.round(Number(result.percentage))}%
          </span>
          <span className="text-sm text-[color:var(--color-ink-soft)]">
            {t("quizzes.result.score")}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="success">
            {t("quizzes.result.correct")}: {result.correct_answers_count}
          </Badge>
          <Badge variant="destructive">
            {t("quizzes.result.wrong")}: {result.wrong_answers_count}
          </Badge>
          <Badge variant="neutral">
            {t("quizzes.result.unanswered")}: {result.unanswered_count}
          </Badge>
        </div>
        {result.recommendations && result.recommendations.length > 0 ? (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold text-[color:var(--color-ink)]">
              {t("quizzes.result.recommendations")}
            </h3>
            <ul className="flex flex-col gap-1.5 ps-4 text-sm text-[color:var(--color-ink-soft)]">
              {result.recommendations.map((recommendation, index) => (
                <li key={index} className="list-disc">
                  {recommendation}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {result.wrong_answers_count > 0 ? <ImportMistakesButton attemptId={attemptId} /> : null}
        <Button variant="outline" onClick={onBack}>
          {t("common.back")}
        </Button>
      </Card>

      {result.answers.length > 0 ? (
        <section aria-labelledby="quiz-review" className="mt-6">
          <h2 id="quiz-review" className="mb-3 text-lg font-bold text-[color:var(--color-ink)]">
            {t("quizzes.result.review")}
          </h2>
          <ol className="flex flex-col gap-3">
            {[...result.answers]
              .sort((a, b) => a.order - b.order)
              .map((answer, index) => (
                <li key={answer.question_id}>
                  <Card
                    className={
                      answer.is_correct
                        ? "border-[color:var(--color-success)]/40"
                        : "border-[color:var(--color-destructive)]/40"
                    }
                  >
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold leading-7 text-[color:var(--color-ink)]">
                        <span className="me-2 text-[color:var(--color-ink-faint)]">
                          {t("quizzes.result.questionN", { n: index + 1 })}
                        </span>
                        {answer.text}
                      </p>
                      <Badge variant={answer.is_correct ? "success" : "destructive"}>
                        {answer.is_correct ? t("quizzes.result.correct") : t("quizzes.result.wrong")}
                      </Badge>
                    </div>
                    <dl className="flex flex-col gap-1.5 text-sm">
                      <div className="flex flex-wrap gap-2">
                        <dt className="text-[color:var(--color-ink-faint)]">
                          {t("quizzes.result.yourAnswer")}:
                        </dt>
                        <dd className="text-[color:var(--color-ink)]">
                          {answer.selected_choice?.text ||
                            answer.text_answer ||
                            t("quizzes.result.noAnswer")}
                        </dd>
                      </div>
                      {!answer.is_correct && answer.correct_choice ? (
                        <div className="flex flex-wrap gap-2">
                          <dt className="text-[color:var(--color-ink-faint)]">
                            {t("quizzes.result.correctAnswer")}:
                          </dt>
                          <dd className="font-semibold text-[color:var(--color-success)]">
                            {answer.correct_choice.text}
                          </dd>
                        </div>
                      ) : null}
                      {answer.explanation ? (
                        <div className="mt-1 rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] px-3 py-2">
                          <dt className="text-xs font-semibold text-[color:var(--color-ink)]">
                            {t("quizzes.result.explanation")}
                          </dt>
                          <dd className="leading-6 text-[color:var(--color-ink-soft)]">
                            {answer.explanation}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                  </Card>
                </li>
              ))}
          </ol>
        </section>
      ) : null}
    </FadeIn>
  );
}
