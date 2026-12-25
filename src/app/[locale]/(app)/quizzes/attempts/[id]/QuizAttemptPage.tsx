"use client";

import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useQuizAttempt } from "@/features/quizzes/attempt/useQuizAttempt";
import { QuizAttemptForm } from "@/features/quizzes/attempt/QuizAttemptForm";
import { QuizAttemptReview } from "@/features/quizzes/attempt/QuizAttemptReview";
import { QuizAttemptAbandoned } from "@/features/quizzes/attempt/QuizAttemptAbandoned";
import { PageHeader } from "@/components/ui/PageHeader";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { HealthNotice } from "@/features/health/HealthNotice";
import { detailHref } from "@/lib/routing/detail-href";

/**
 * Quiz attempt route: wires the `useQuizAttempt` hook to the three
 * presentational states (in-progress form, submitted review, abandoned).
 * No timer, answer or mutation logic lives here.
 */
export function QuizAttemptPage({ id }: { id: string }) {
  const t = useTranslations();
  const router = useRouter();
  const {
    attempt,
    result,
    answers,
    questionIndex,
    setQuestionIndex,
    remainingSeconds,
    submit,
    recordChoice,
    recordTextAnswer,
    isSubmitting,
    submitError,
  } = useQuizAttempt(id);

  if (attempt.isPending) return <LoadingState label={t("common.loading")} />;
  if (attempt.isError || !attempt.data) {
    return <ApiErrorState error={attempt.error} onRetry={() => attempt.refetch()} />;
  }

  const data = attempt.data;
  const backToQuiz = () => router.push(detailHref("quizzes", data.quiz.id));

  if (data.status === "abandoned") {
    return <QuizAttemptAbandoned quizTitle={data.quiz.title} onBack={backToQuiz} />;
  }

  if (data.status === "submitted") {
    return (
      <div>
        <PageHeader title={t("quizzes.result.title")} description={data.quiz.title} />
        <HealthNotice className="mb-6" />
        {result.isPending ? (
          <LoadingState label={t("common.loading")} />
        ) : result.isError || !result.data ? (
          <ApiErrorState error={result.error} onRetry={() => result.refetch()} />
        ) : (
          <QuizAttemptReview attemptId={data.id} result={result.data} onBack={backToQuiz} />
        )}
      </div>
    );
  }

  const totalQuestions = data.quiz.questions.length;
  return (
    <QuizAttemptForm
      quizTitle={data.quiz.title}
      questions={data.quiz.questions}
      questionIndex={questionIndex}
      answers={answers}
      remainingSeconds={remainingSeconds}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onSelectChoice={recordChoice}
      onTextAnswerBlur={recordTextAnswer}
      onPrevious={() => setQuestionIndex((index) => Math.max(0, index - 1))}
      onNext={() => setQuestionIndex((index) => Math.min(totalQuestions - 1, index + 1))}
      onSubmit={submit}
    />
  );
}
