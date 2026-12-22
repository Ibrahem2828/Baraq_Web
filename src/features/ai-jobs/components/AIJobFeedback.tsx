"use client";

import { useTranslations } from "next-intl";
import { Check, ThumbsDown, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useSubmitAIJobFeedback } from "../hooks/useAIJob";

/**
 * One-tap "was this useful?" on a finished AI job. Same payload as the mobile
 * app (5 + helpful, or 1 + not helpful) so both clients feed one signal.
 */
export function AIJobFeedback({ publicId }: { publicId: string }) {
  const t = useTranslations("aiJobs.feedback");
  const feedback = useSubmitAIJobFeedback(publicId);

  if (feedback.isSuccess) {
    return (
      <p
        role="status"
        className="message-in flex items-center gap-2 text-sm text-[color:var(--color-ink-soft)]"
      >
        <Check className="size-4 text-[color:var(--color-success)]" aria-hidden="true" />
        {t("thanks")}
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] px-3 py-2">
      <span className="text-sm font-semibold text-[color:var(--color-ink)]">{t("question")}</span>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="secondary"
          loading={feedback.isPending}
          onClick={() => feedback.mutate({ rating: 5, is_helpful: true })}
        >
          <ThumbsUp className="size-4" aria-hidden="true" />
          {t("yes")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={feedback.isPending}
          onClick={() => feedback.mutate({ rating: 1, is_helpful: false })}
        >
          <ThumbsDown className="size-4" aria-hidden="true" />
          {t("no")}
        </Button>
      </div>
      {feedback.isError ? (
        <span role="alert" className="text-xs text-[color:var(--color-destructive)]">
          {t("error")}
        </span>
      ) : null}
    </div>
  );
}
