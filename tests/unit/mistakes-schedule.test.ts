import { describe, expect, it } from "vitest";
import {
  MAX_BOX,
  REVIEW_INTERVALS_DAYS,
  addToTally,
  boxProgress,
  calendarDaysUntil,
  clampBox,
  dueCountLabel,
  emptyTally,
  isDueToday,
  nextBox,
  nextReviewLabel,
  queueItemKey,
  reviewOutcome,
  sessionPercent,
} from "@/features/mistakes/schedule";
import type { ReviewQueueItem } from "@/types/domain";

// Local-time constructors on purpose: "today" is the student's calendar day.
const noon = new Date(2026, 11, 24, 12, 0, 0);
const late = new Date(2026, 11, 24, 23, 59, 0);
const early = new Date(2026, 11, 24, 0, 1, 0);

describe("the Leitner ladder mirrors the backend", () => {
  it("has the agreed intervals", () => {
    expect([...REVIEW_INTERVALS_DAYS]).toEqual([1, 2, 4, 7, 14, 30, 60]);
    expect(MAX_BOX).toBe(6);
  });

  it("moves boxes like apps/mistakes/scheduling.py next_box", () => {
    expect(nextBox(4, "again")).toBe(0);
    expect(nextBox(4, "hard")).toBe(3);
    expect(nextBox(0, "hard")).toBe(0);
    expect(nextBox(4, "good")).toBe(5);
    expect(nextBox(4, "easy")).toBe(6);
    expect(nextBox(6, "good")).toBe(6);
    expect(nextBox(5, "easy")).toBe(6);
  });

  it("clamps garbage boxes", () => {
    expect(clampBox(-3)).toBe(0);
    expect(clampBox(99)).toBe(6);
    expect(clampBox(Number.NaN)).toBe(0);
    expect(clampBox(2.9)).toBe(2);
  });

  it("previews the interval, and masters only a mistake that lands in the top box on good/easy", () => {
    expect(reviewOutcome(0, "good")).toEqual({ box: 1, days: 2, mastered: false });
    expect(reviewOutcome(3, "again")).toEqual({ box: 0, days: 1, mastered: false });
    expect(reviewOutcome(5, "good")).toEqual({ box: 6, days: 60, mastered: true });
    expect(reviewOutcome(4, "easy")).toEqual({ box: 6, days: 60, mastered: true });
    expect(reviewOutcome(6, "hard")).toEqual({ box: 5, days: 30, mastered: false });
    // flashcards never retire
    expect(reviewOutcome(5, "good", false).mastered).toBe(false);
  });
});

describe("due by local calendar day", () => {
  it("counts whole local days, not 24-hour blocks", () => {
    expect(calendarDaysUntil(new Date(2026, 11, 24, 23, 59), early)).toBe(0);
    expect(calendarDaysUntil(new Date(2026, 11, 25, 0, 1), late)).toBe(1);
    expect(calendarDaysUntil(new Date(2026, 11, 23, 23, 59), early)).toBe(-1);
    expect(calendarDaysUntil(new Date(2026, 11, 31), noon)).toBe(7);
  });

  it("is not thrown off by a DST change inside the span", () => {
    const march = new Date(2026, 2, 1, 12);
    expect(calendarDaysUntil(new Date(2026, 3, 1, 12), march)).toBe(31);
    expect(calendarDaysUntil(new Date(2026, 9, 25, 12), new Date(2026, 10, 2, 12))).toBe(-8);
  });

  it("treats an item due later today as due today", () => {
    expect(isDueToday(new Date(2026, 11, 24, 18), noon)).toBe(true);
    expect(isDueToday(new Date(2026, 11, 24, 6), noon)).toBe(true);
    expect(isDueToday(new Date(2026, 11, 20), noon)).toBe(true);
    expect(isDueToday(new Date(2026, 11, 25, 0, 1), late)).toBe(false);
  });

  it("accepts ISO strings and rejects invalid ones", () => {
    expect(isDueToday(new Date(2026, 11, 24, 9).toISOString(), noon)).toBe(true);
    expect(isDueToday("not a date", noon)).toBe(false);
    expect(calendarDaysUntil("", noon)).toBeNull();
    expect(nextReviewLabel("nope", noon)).toBeNull();
  });
});

describe("next review label", () => {
  it("says today, tomorrow, in N days, or overdue", () => {
    expect(nextReviewLabel(new Date(2026, 11, 24, 20), noon)).toEqual({ kind: "today" });
    expect(nextReviewLabel(new Date(2026, 11, 25, 1), noon)).toEqual({ kind: "tomorrow" });
    expect(nextReviewLabel(new Date(2026, 11, 28), noon)).toEqual({ kind: "inDays", days: 4 });
    expect(nextReviewLabel(new Date(2026, 11, 21), noon)).toEqual({ kind: "overdue", days: 3 });
  });
});

describe("box progress", () => {
  it("is one step per box on the seven-step ladder", () => {
    expect(boxProgress(0)).toEqual({ step: 1, total: 7, percent: 14, mastered: false });
    expect(boxProgress(3)).toMatchObject({ step: 4, percent: 57 });
    expect(boxProgress(6)).toMatchObject({ step: 7, percent: 100, mastered: false });
  });

  it("is complete for a mastered entry whatever its box says", () => {
    expect(boxProgress(2, "mastered")).toEqual({ step: 7, total: 7, percent: 100, mastered: true });
  });

  it("does not overflow on a bad box", () => {
    expect(boxProgress(42).step).toBe(7);
    expect(boxProgress(-1).step).toBe(1);
  });
});

describe("queue helpers", () => {
  const mistake = { kind: "mistake", mistake: { id: 5 }, flashcard: null } as unknown as ReviewQueueItem;
  const card = {
    kind: "flashcard",
    mistake: null,
    flashcard: { summary: 3, flashcard_index: 2 },
  } as unknown as ReviewQueueItem;

  it("keys rows of both kinds uniquely", () => {
    expect(queueItemKey(mistake)).toBe("m-5");
    expect(queueItemKey(card)).toBe("f-3-2");
  });

  it("caps the due count label at the queue limit", () => {
    expect(dueCountLabel(7)).toBe("7");
    expect(dueCountLabel(100)).toBe("100+");
  });

  it("tallies a session", () => {
    let tally = emptyTally(4);
    expect(sessionPercent(tally)).toBe(0);
    for (const result of ["good", "again", "easy", "hard"] as const) tally = addToTally(tally, result);
    expect(tally).toEqual({ total: 4, reviewed: 4, remembered: 2, forgotten: 2 });
    expect(sessionPercent(tally)).toBe(100);
    expect(sessionPercent(emptyTally(0))).toBe(0);
  });
});
