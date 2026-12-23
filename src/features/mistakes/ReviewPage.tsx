"use client";

import { useTranslations } from "next-intl";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { LoadingState } from "@/components/feedback/LoadingState";
import { useReviewQueue } from "./hooks/useMistakes";
import { ReviewSession } from "./ReviewSession";

/** Loads today's queue, then hands a snapshot of it to the session. */
export function ReviewPage() {
  const t = useTranslations();
  const queue = useReviewQueue();

  if (queue.isPending) return <LoadingState label={t("common.loading")} />;
  if (queue.isError) {
    return (
      <ApiErrorState
        error={queue.error}
        title={t("mistakes.review.loadError")}
        onRetry={() => queue.refetch()}
      />
    );
  }
  // The queue query refetches after the session ends; the session keeps its own snapshot.
  return <ReviewSession initialItems={queue.data} />;
}
