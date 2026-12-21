"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, ChevronLeft, ChevronRight, LifeBuoy, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { cn } from "@/lib/utils/cn";
import { cardKey, countMarks, nextIndex, rescueDeck, type Card as FlashCard } from "./deck";
import { useDeckMarks } from "./useDeckMarks";

/**
 * Review before you flip: one card at a time, question first. The learner marks
 * each card known or difficult; "exam rescue" then shows only the difficult
 * ones. Pure client logic, no AI tokens.
 */
export function FlashcardDeck({
  cards,
  summaryId,
}: {
  cards: FlashCard[];
  summaryId: number | string;
}) {
  const t = useTranslations("study.deck");
  const { marks, setMark, reset } = useDeckMarks(summaryId);
  const [rescue, setRescue] = useState(false);
  const [position, setPosition] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const deck = rescue ? rescueDeck(cards, marks) : cards;
  const index = Math.min(position, Math.max(0, deck.length - 1));
  const card = deck[index];
  const counts = countMarks(cards, marks);

  const go = (direction: number) => {
    setRevealed(false);
    setPosition(nextIndex(index, deck.length, direction));
  };
  const classify = (mark: "known" | "difficult") => {
    if (!card) return;
    setMark(cardKey(card), mark);
    setRevealed(false);
    // In rescue mode a card marked known leaves the deck, so stay on the same slot.
    if (!(rescue && mark === "known")) setPosition(nextIndex(index, deck.length, 1));
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-base font-bold text-[color:var(--color-ink)]">{t("title")}</h3>
        <Button
          size="sm"
          variant={rescue ? "primary" : "outline"}
          aria-pressed={rescue}
          onClick={() => {
            setRescue((value) => !value);
            setPosition(0);
            setRevealed(false);
          }}
        >
          <LifeBuoy className="size-4" aria-hidden="true" />
          {rescue ? t("allCards") : t("rescue")}
        </Button>
      </div>

      <Progress
        value={counts.known}
        max={Math.max(cards.length, 1)}
        label={t("knownOf", { known: counts.known, total: cards.length })}
      />
      <p className="text-xs text-[color:var(--color-ink-soft)]" aria-live="polite">
        {t("difficultCount", { count: counts.difficult })}
      </p>

      {!card ? (
        <p className="rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] p-5 text-center text-sm text-[color:var(--color-ink-soft)]">
          {rescue ? t("noDifficult") : t("noCards")}
        </p>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-expanded={revealed}
            className={cn(
              "flex min-h-44 w-full flex-col items-start justify-center gap-3 rounded-[var(--radius-lg)] border-2 p-6 text-start transition-[border-color,background-color] duration-[var(--duration-normal)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none",
              revealed
                ? "border-[color:var(--color-accent-solid)] bg-[color:var(--color-accent-solid)]/10"
                : "border-[color:var(--color-border)] bg-[color:var(--color-bg-soft)]",
            )}
          >
            <span className="text-xs font-semibold text-[color:var(--color-ink-faint)] tabular-nums">
              {index + 1} / {deck.length}
            </span>
            <span className="text-lg font-bold text-[color:var(--color-ink)]">{card.front}</span>
            {revealed ? (
              <span className="message-in text-base leading-7 text-[color:var(--color-accent)]">
                {card.back}
              </span>
            ) : (
              <span className="text-sm text-[color:var(--color-ink-faint)]">{t("showAnswer")}</span>
            )}
          </button>

          {revealed ? (
            <div className="message-in grid grid-cols-2 gap-3">
              <Button onClick={() => classify("known")}>
                <Check className="size-4" aria-hidden="true" />
                {t("known")}
              </Button>
              <Button variant="outline" onClick={() => classify("difficult")}>
                <X className="size-4" aria-hidden="true" />
                {t("difficult")}
              </Button>
            </div>
          ) : null}

          {deck.length > 1 ? (
            <div className="flex items-center justify-between">
              <Button variant="ghost" size="sm" onClick={() => go(-1)}>
                <ChevronRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                {t("previous")}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => go(1)}>
                {t("next")}
                <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Button>
            </div>
          ) : null}
        </>
      )}

      <div className="flex items-center justify-between gap-3 text-xs text-[color:var(--color-ink-faint)]">
        <span>{t("savedOnDevice")}</span>
        <button
          type="button"
          onClick={reset}
          className="flex items-center gap-1 underline-offset-2 hover:underline"
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          {t("reset")}
        </button>
      </div>
    </Card>
  );
}
