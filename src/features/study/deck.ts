export type CardMark = "known" | "difficult";
export interface Card {
  front: string;
  back: string;
}

/** A stable key for a card inside one summary. */
export const cardKey = (card: Card) => `${card.front}\u0000${card.back}`;

/** Wraps around in both directions; an empty deck stays at 0. */
export function nextIndex(index: number, count: number, direction: number): number {
  return count ? (index + direction + count) % count : 0;
}

/** Exam rescue: only the cards the learner marked difficult. */
export function rescueDeck(cards: Card[], marks: Record<string, CardMark>): Card[] {
  return cards.filter((card) => marks[cardKey(card)] === "difficult");
}

export function countMarks(cards: Card[], marks: Record<string, CardMark>) {
  let known = 0;
  let difficult = 0;
  for (const card of cards) {
    const mark = marks[cardKey(card)];
    if (mark === "known") known += 1;
    else if (mark === "difficult") difficult += 1;
  }
  return { known, difficult, unseen: cards.length - known - difficult };
}

export function parseMarks(raw: string): Record<string, CardMark> {
  try {
    const value = JSON.parse(raw) as unknown;
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    const result: Record<string, CardMark> = {};
    for (const [key, mark] of Object.entries(value)) {
      if (mark === "known" || mark === "difficult") result[key] = mark;
    }
    return result;
  } catch {
    return {};
  }
}
