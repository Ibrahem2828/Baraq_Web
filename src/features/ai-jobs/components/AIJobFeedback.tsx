"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, Star, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { IconButton } from "@/components/ui/IconButton";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/utils/cn";
import { useAIJobFeedback, useSubmitAIJobFeedback } from "../hooks/useAIJob";
import type { AIJobFeedbackReason } from "../api/aiJobsApi";
import {
  MAX_RATING_COMMENT,
  MAX_RATING_REASONS,
  RATING_REASONS,
  RATING_VALUES,
  buildFeedbackPayload,
  editorStateFromFeedback,
  isLowRating,
  type RatingKind,
  type RatingValue,
} from "../rating";

interface AIJobFeedbackProps {
  /** public_id of the completed AI job whose result is being rated. */
  publicId: string;
  /** Decides the wording and the reasons offered; defaults to a neutral result. */
  kind?: RatingKind;
  className?: string;
}

const starTone = (filled: boolean) =>
  filled
    ? "fill-[color:var(--color-warning)] text-[color:var(--color-warning)]"
    : "text-[color:var(--color-ink-faint)]";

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
  const [hidden, setHidden] = useState(false);
  const [editing, setEditing] = useState(false);
  const [started, setStarted] = useState(false);
  const [rating, setRating] = useState<RatingValue | 0>(0);
  const [reasons, setReasons] = useState<AIJobFeedbackReason[]>([]);
  const [comment, setComment] = useState("");

  const saved = savedQuery.data ?? null;
  if (hidden) return null;

  // The student already rated this result: show their stars and offer to change them.
  if (saved && !editing && !started) {
    const shown = editorStateFromFeedback(kind, saved);
    const label = shown.rating ? t(`stars.${shown.rating}`) : "";
    return (
      <Card className={cn("flex flex-col gap-3", className)}>
        <div className="flex items-center gap-2">
          <Check className="size-4 shrink-0 text-[color:var(--color-success)]" aria-hidden="true" />
          <p role="status" className="flex-1 text-sm font-semibold text-[color:var(--color-ink)]">
            {t("thanks")}
          </p>
          <IconButton aria-label={t("dismiss")} size="sm" onClick={() => setHidden(true)}>
            <X className="size-4" aria-hidden="true" />
          </IconButton>
        </div>
        <p
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[color:var(--color-ink-soft)]"
          aria-label={t("savedLabel", { value: shown.rating, label })}
        >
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
          onClick={() => {
            const next = editorStateFromFeedback(kind, saved);
            setRating(next.rating);
            setReasons(next.reasons);
            setComment(next.comment);
            setStarted(true);
            setEditing(true);
          }}
        >
          {t("edit")}
        </Button>
      </Card>
    );
  }

  const pending = submit.isPending;
  const choose = (value: RatingValue) => {
    if (pending) return;
    setStarted(true);
    setRating(value);
    // A positive rating never carries "what can be better" reasons.
    if (!isLowRating(value)) setReasons([]);
  };
  const onSubmit = () => {
    if (!rating || pending) return;
    setStarted(true);
    submit.mutate(buildFeedbackPayload(rating, kind, reasons, comment), {
      onSuccess: () => {
        setEditing(false);
        setStarted(false);
        submit.reset();
      },
    });
  };
  const reasonCodes = RATING_REASONS[kind] ?? RATING_REASONS.generic;

  return (
    <Card className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <h3 className="text-base font-bold text-[color:var(--color-ink)]">{t(`title.${kind}`)}</h3>
          <p className="mt-0.5 text-xs text-[color:var(--color-ink-soft)]">{t("subtitle")}</p>
        </div>
        <IconButton aria-label={t("dismiss")} size="sm" onClick={() => setHidden(true)}>
          <X className="size-4" aria-hidden="true" />
        </IconButton>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <div role="radiogroup" aria-label={t("groupLabel")} className="flex items-center gap-1">
          {RATING_VALUES.map((value) => {
            const filled = rating >= value;
            const checked = rating === value;
            return (
              <label
                key={value}
                className={cn(
                  "relative inline-flex size-11 items-center justify-center rounded-full",
                  pending ? "cursor-not-allowed opacity-60" : "cursor-pointer",
                )}
              >
                <input
                  type="radio"
                  name={`rating-${publicId}`}
                  value={value}
                  checked={checked}
                  disabled={pending}
                  onChange={() => choose(value)}
                  aria-label={t("starLabel", { value, label: t(`stars.${value}`) })}
                  className="peer sr-only"
                />
                <span className="inline-flex size-11 items-center justify-center rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-[color:var(--color-accent-solid)] peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-[color:var(--color-surface)]">
                  <Star aria-hidden="true" className={cn("size-7", starTone(filled))} />
                </span>
              </label>
            );
          })}
        </div>
        <p
          aria-live="polite"
          className={cn(
            "text-sm font-semibold",
            rating ? "text-[color:var(--color-ink)]" : "text-[color:var(--color-ink-soft)]",
          )}
        >
          {rating ? t(`stars.${rating}`) : t("hint")}
        </p>
      </div>

      {rating && isLowRating(rating) ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-[color:var(--color-ink-soft)]">
            {t("reasonsPrompt", { max: MAX_RATING_REASONS })}
          </p>
          <div className="flex flex-wrap gap-2">
            {reasonCodes.map((code) => (
              <Chip
                key={code}
                selected={reasons.includes(code)}
                disabled={pending}
                onClick={() => {
                  if (pending) return;
                  setStarted(true);
                  setReasons((previous) =>
                    previous.includes(code)
                      ? previous.filter((item) => item !== code)
                      : previous.length >= MAX_RATING_REASONS
                        ? previous
                        : [...previous, code],
                  );
                }}
              >
                {t(`reasons.${kind}.${code}`)}
              </Chip>
            ))}
          </div>
        </div>
      ) : null}

      {rating ? (
        <Textarea
          label={t(isLowRating(rating) ? "comment.low" : "comment.high")}
          placeholder={t(isLowRating(rating) ? "placeholder.low" : "placeholder.high")}
          rows={2}
          maxLength={MAX_RATING_COMMENT}
          value={comment}
          disabled={pending}
          onChange={(event) => {
            setStarted(true);
            setComment(event.target.value);
          }}
        />
      ) : null}

      {submit.isError ? (
        <p role="alert" className="text-xs text-[color:var(--color-destructive)]">
          {t("error")}
        </p>
      ) : null}

      <Button
        onClick={onSubmit}
        disabled={!rating || pending}
        loading={pending}
        className="self-start"
      >
        {rating ? t("submit") : t("choose")}
      </Button>
    </Card>
  );
}
