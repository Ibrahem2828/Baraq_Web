"use client";

import { useTranslations } from "next-intl";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { RATING_VALUES, type RatingValue } from "../rating";

/** Shared star fill tone for the interactive group and the saved summary. */
export const starTone = (filled: boolean) =>
  filled
    ? "fill-[color:var(--color-warning)] text-[color:var(--color-warning)]"
    : "text-[color:var(--color-ink-faint)]";

interface RatingStarsProps {
  /** Radio group name — one per rated job so cards never share a group. */
  name: string;
  value: RatingValue | 0;
  disabled?: boolean;
  onChange: (value: RatingValue) => void;
}

/**
 * Presentational 1–5 star radio group plus its polite live region announcing
 * the selected rating (or the "choose a rating" hint before one is picked).
 */
export function RatingStars({ name, value, disabled = false, onChange }: RatingStarsProps) {
  const t = useTranslations("aiJobs.feedback");

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
      <div role="radiogroup" aria-label={t("groupLabel")} className="flex items-center gap-1">
        {RATING_VALUES.map((star) => {
          const filled = value >= star;
          const checked = value === star;
          return (
            <label
              key={star}
              className={cn(
                "relative inline-flex size-11 items-center justify-center rounded-full",
                disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
              )}
            >
              <input
                type="radio"
                name={name}
                value={star}
                checked={checked}
                disabled={disabled}
                onChange={() => onChange(star)}
                aria-label={t("starLabel", { value: star, label: t(`stars.${star}`) })}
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
          value ? "text-[color:var(--color-ink)]" : "text-[color:var(--color-ink-soft)]",
        )}
      >
        {value ? t(`stars.${value}`) : t("hint")}
      </p>
    </div>
  );
}
