"use client";

import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/feedback/EmptyState";

export interface QuizAttemptAbandonedProps {
  quizTitle: string;
  onBack: () => void;
}

/** Abandoned attempt: the quiz title and a localized "attempt abandoned" notice with a way back. */
export function QuizAttemptAbandoned({ quizTitle, onBack }: QuizAttemptAbandonedProps) {
  const t = useTranslations();

  return (
    <div>
      <PageHeader title={quizTitle} />
      <EmptyState
        title={t("quizzes.attempt.abandonedTitle")}
        action={<Button onClick={onBack}>{t("common.back")}</Button>}
      />
    </div>
  );
}
