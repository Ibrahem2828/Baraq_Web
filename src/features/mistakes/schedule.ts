import type { MistakeStatus, ReviewQueueItem, ReviewResult } from "@/types/domain";

/**
 * Client-side mirror of the backend's Leitner ladder
 * (`apps/mistakes/scheduling.py`). The server is the authority on what it
 * stores; this module only turns that state into labels, progress and
 * "what will happen if I press this", so the numbers must stay in step.
 */
export const REVIEW_INTERVALS_DAYS = [1, 2, 4, 7, 14, 30, 60] as const;
export const MAX_BOX = REVIEW_INTERVALS_DAYS.length - 1;
export const REVIEW_RESULTS: readonly ReviewResult[] = ["again", "hard", "good", "easy"];

export function clampBox(box: number): number {
  if (!Number.isFinite(box)) return 0;
  return Math.min(MAX_BOX, Math.max(0, Math.trunc(box)));
}

export function nextBox(box: number, result: ReviewResult): number {
  const current = clampBox(box);
  switch (result) {
    case "again":
      return 0;
    case "hard":
      return Math.max(0, current - 1);
    case "good":
      return Math.min(MAX_BOX, current + 1);
    case "easy":
      return Math.min(MAX_BOX, current + 2);
  }
}

export interface ReviewOutcome {
  box: number;
  /** Days until the item comes back. */
  days: number;
  /** A mistake that lands in the top box on good/easy is retired. */
  mastered: boolean;
}

/** What pressing `result` on an item in `box` will do (flashcards are never mastered). */
export function reviewOutcome(box: number, result: ReviewResult, canMaster = true): ReviewOutcome {
  const next = nextBox(box, result);
  return {
    box: next,
    days: REVIEW_INTERVALS_DAYS[next],
    mastered: canMaster && next === MAX_BOX && (result === "good" || result === "easy"),
  };
}

function toDate(value: string | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Whole local calendar days from `now` to `target` (negative = past). Uses the
 * local Y/M/D of both, so 23:59 tonight is "today" and 00:01 tomorrow is
 * "tomorrow" regardless of the hour, and a DST change cannot shift the count.
 */
export function calendarDaysUntil(target: string | Date, now: Date = new Date()): number | null {
  const date = toDate(target);
  if (!date) return null;
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const b = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((b - a) / 86_400_000);
}

/** Due when its local calendar day is today or earlier. */
export function isDueToday(nextReviewAt: string | Date, now: Date = new Date()): boolean {
  const days = calendarDaysUntil(nextReviewAt, now);
  return days !== null && days <= 0;
}

export type NextReviewLabel =
  | { kind: "today" }
  | { kind: "tomorrow" }
  | { kind: "inDays"; days: number }
  | { kind: "overdue"; days: number };

/** What to say about when an item comes back: today / tomorrow / in N days / overdue by N days. */
export function nextReviewLabel(
  nextReviewAt: string | Date,
  now: Date = new Date(),
): NextReviewLabel | null {
  const days = calendarDaysUntil(nextReviewAt, now);
  if (days === null) return null;
  if (days < 0) return { kind: "overdue", days: -days };
  if (days === 0) return { kind: "today" };
  if (days === 1) return { kind: "tomorrow" };
  return { kind: "inDays", days };
}

export interface BoxProgress {
  /** 1-based step on the ladder (1..total); a mastered item is on the last step. */
  step: number;
  total: number;
  percent: number;
  mastered: boolean;
}

export function boxProgress(box: number, status: MistakeStatus = "active"): BoxProgress {
  const total = REVIEW_INTERVALS_DAYS.length;
  if (status === "mastered") return { step: total, total, percent: 100, mastered: true };
  const step = clampBox(box) + 1;
  return { step, total, percent: Math.round((step / total) * 100), mastered: false };
}

/** Stable React key for a queue row. */
export function queueItemKey(item: ReviewQueueItem): string {
  return item.kind === "mistake"
    ? `m-${item.mistake.id}`
    : `f-${item.flashcard.summary}-${item.flashcard.flashcard_index}`;
}

export function dueCountLabel(count: number, cap = 100): string {
  return count >= cap ? `${cap}+` : String(count);
}

export interface SessionTally {
  total: number;
  reviewed: number;
  remembered: number;
  forgotten: number;
}

export function emptyTally(total: number): SessionTally {
  return { total, reviewed: 0, remembered: 0, forgotten: 0 };
}

/** Folds one answer into the running tally; again/hard count as "forgotten", good/easy as "remembered". */
export function addToTally(tally: SessionTally, result: ReviewResult): SessionTally {
  const remembered = result === "good" || result === "easy";
  return {
    ...tally,
    reviewed: tally.reviewed + 1,
    remembered: tally.remembered + (remembered ? 1 : 0),
    forgotten: tally.forgotten + (remembered ? 0 : 1),
  };
}

export function sessionPercent(tally: SessionTally): number {
  return tally.total === 0 ? 0 : Math.round((tally.reviewed / tally.total) * 100);
}
