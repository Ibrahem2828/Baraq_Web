"use client";

import { useTranslations } from "next-intl";
import { Check, Star, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { IconButton } from "@/components/ui/IconButton";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/utils/cn";
import { useAIJobFeedback, useSubmitAIJobFeedback } from "../hooks/useAIJob";
import { ratingDraftView, useRatingDraft } from "../hooks/useRatingDraft";
import {
  MAX_RATING_COMMENT,
  RATING_REASONS,
  RATING_VALUES,
  editorStateFromFeedback,
  isLowRating,
  type RatingKind,
  type RatingValue,
} from "../rating";
import { RatingStars, starTone } from "./RatingStars";

interface AIJobFeedbackProps {
  /** public_id of the completed AI job whose result is being rated. */
  publicId: string;
  /** Decides the wording and the reasons offered; defaults to a neutral result. */
  kind?: RatingKind;
  className?: string;
}

/**
 * One rating card for a finished result: 1-5 stars, then (for ratings of 1-3)
 * optional "what can be better?" reasons and an optional note. Sending stores
 * the rating through POST /ai/jobs/{id}/feedback/ (one per job and student);
 * the existing rating is read with GET so a reopened result shows what the
 * student chose and lets them edit it.
 */
export function AIJobFeedback({ publicId, kind = "generic", className }: AIJobFeedbackProps) {
  const t = useTranslations("aiJobs.feedback");
  const savedQuery = useAIJobFeedback(publicId);
  const submit = useSubmitAIJobFeedback(publicId);
  const draft = useRatingDraft(kind);

  const saved = savedQuery.data ?? null;
  const view = ratingDraftView(draft, saved);
  if (view === "hidden") return null;

  // The student already rated this result: show their stars and offer to change them.
  if (view === "saved" && saved) {
    const shown = editorStateFromFeedback(kind, saved);
    const label = shown.rating ? t(`stars.${shown.rating}`) : "";
    return (
      <Card className={cn("flex flex-col gap-3", className)}>
        <div className="flex items-center gap-2">
          <Check className="size-4 shrink-0 text-[color:var(--color-success)]" aria-hidden="true" />
          <p role="status" className="flex-1 text-sm font-semibold text-[color:var(--color-ink)]">
            {t("thanks")}
          </p>
          <IconButton aria-label={t("dismiss")} size="sm" onClick={draft.dismiss}>
            <X className="size-4" aria-hidden="true" />
          </IconButton>
        </div>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[color:var(--color-ink-soft)]">
          <span className="sr-only">{t("savedLabel", { value: shown.rating, label })}</span>
          <span className="flex items-center gap-0.5" aria-hidden="true">
            {RATING_VALUES.map((value) => (
              <Star key={value} className={cn("size-4", starTone(value <= shown.rating))} />
            ))}
          </span>
          <span aria-hidden="true">{t("savedText", { value: shown.rating, label })}</span>
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => draft.beginEdit(saved)}
        >
          {t("edit")}
        </Button>
      </Card>
    );
  }

  const pending = submit.isPending;
  const choose = (value: RatingValue) => {
    if (!pending) draft.choose(value);
  };
  const onSubmit = () => {
    const payload = draft.buildPayload();
    if (!payload || pending) return;
    submit.mutate(payload, {
      onSuccess: () => {
        draft.markSaved();
        submit.reset();
      },
    });
  };
  const reasonCodes = RATING_REASONS[kind] ?? RATING_REASONS.generic;
  const lowRating = draft.rating !== 0 && isLowRating(draft.rating);

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <h3 className="text-base font-bold text-[color:var(--color-ink)]">
            {t(`title.${kind}`)}
          </h3>
          <p className="mt-0.5 text-xs text-[color:var(--color-ink-soft)]">{t("subtitle")}</p>
        </div>
        <IconButton aria-label={t("dismiss")} size="sm" onClick={draft.dismiss}>
          <X className="size-4" aria-hidden="true" />
        </IconButton>
      </div>

      <RatingStars
        name={`rating-${publicId}`}
        value={draft.rating}
        disabled={pending}
        onChange={choose}
      />

      {lowRating ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-[color:var(--color-ink-soft)]">
            {t("reasonsPrompt", { max: draft.maxReasons })}
          </p>
          <div className="flex flex-wrap gap-2">
            {reasonCodes.map((code) => (
              <Chip
                key={code}
                selected={draft.reasons.includes(code)}
                disabled={pending}
                onClick={() => {
                  if (pending) return;
                  draft.toggleReason(code);
                }}
              >
                {t(`reasons.${kind}.${code}`)}
              </Chip>
            ))}
          </div>
        </div>
      ) : null}

      {draft.rating ? (
        <Textarea
          label={t(lowRating ? "comment.low" : "comment.high")}
          placeholder={t(lowRating ? "placeholder.low" : "placeholder.high")}
          rows={2}
          maxLength={MAX_RATING_COMMENT}
          value={draft.comment}
          disabled={pending}
          onChange={(event) => draft.setComment(event.target.value)}
        />
      ) : null}

      {submit.isError ? (
        <p role="alert" className="text-xs text-[color:var(--color-destructive)]">
          {t("error")}
        </p>
      ) : null}

      <Button
        onClick={onSubmit}
        disabled={!draft.rating || pending}
        loading={pending}
        className="self-start"
      >
        {draft.rating ? t("submit") : t("choose")}
      </Button>
    </Card>
  );
}
