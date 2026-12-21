import { describe, expect, it } from "vitest";
import { cardKey, countMarks, nextIndex, parseMarks, rescueDeck } from "@/features/study/deck";

const cards = [
  { front: "س1", back: "ج1" },
  { front: "س2", back: "ج2" },
  { front: "س3", back: "ج3" },
];

describe("flashcard deck", () => {
  it("wraps both ways and survives an empty deck", () => {
    expect(nextIndex(2, 3, 1)).toBe(0);
    expect(nextIndex(0, 3, -1)).toBe(2);
    expect(nextIndex(0, 0, 1)).toBe(0);
  });
  it("rescue keeps only difficult cards and counts add up", () => {
    const marks = {
      [cardKey(cards[0])]: "known" as const,
      [cardKey(cards[1])]: "difficult" as const,
    };
    expect(rescueDeck(cards, marks)).toEqual([cards[1]]);
    expect(countMarks(cards, marks)).toEqual({ known: 1, difficult: 1, unseen: 1 });
  });
  it("ignores corrupt stored marks", () => {
    expect(parseMarks("not json")).toEqual({});
    expect(parseMarks("[1,2]")).toEqual({});
    expect(parseMarks('{"a":"known","b":"weird"}')).toEqual({ a: "known" });
  });
});
