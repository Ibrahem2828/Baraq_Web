import { describe, expect, it } from "vitest";
import { daysUntil, examPhase, localIsoDay, nextExam } from "@/features/exams/countdown";

describe("daysUntil", () => {
  it("counts calendar days regardless of the time of day", () => {
    expect(daysUntil("2026-06-10", new Date(2026, 5, 10, 0, 0, 1))).toBe(0);
    expect(daysUntil("2026-06-10", new Date(2026, 5, 10, 23, 59, 59))).toBe(0);
    expect(daysUntil("2026-06-11", new Date(2026, 5, 10, 23, 59, 59))).toBe(1);
    expect(daysUntil("2026-06-11", new Date(2026, 5, 10, 0, 0, 1))).toBe(1);
    expect(daysUntil("2026-06-25", new Date(2026, 5, 10, 13, 0))).toBe(15);
  });

  it("is negative once the exam day has passed", () => {
    expect(daysUntil("2026-06-09", new Date(2026, 5, 10, 8, 0))).toBe(-1);
    expect(daysUntil("2025-06-10", new Date(2026, 5, 10, 8, 0))).toBe(-365);
  });

  it("crosses month and year boundaries and leap days", () => {
    expect(daysUntil("2027-01-01", new Date(2026, 11, 31, 22, 0))).toBe(1);
    expect(daysUntil("2028-03-01", new Date(2028, 1, 28, 12, 0))).toBe(2);
    expect(daysUntil("2027-03-01", new Date(2027, 1, 28, 12, 0))).toBe(1);
  });

  it("never drifts by a day across a whole year of days and clock times (DST safe)", () => {
    // Walk every civil day of 2026 at the start and the end of the day. In a
    // zone with DST this fails for any hours/86400000 implementation.
    const base = new Date(2026, 0, 1);
    for (let i = 0; i < 366; i += 1) {
      for (const [h, m, s] of [
        [0, 0, 1],
        [12, 0, 0],
        [23, 59, 59],
      ]) {
        const now = new Date(2026, 0, 1 + i, h, m, s);
        const target = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i + 10);
        const iso = localIsoDay(target);
        expect(daysUntil(iso, now), `${iso} from ${now.toString()}`).toBe(10);
      }
    }
  });

  it("returns NaN for something that is not a real date", () => {
    expect(daysUntil("2026-02-30")).toBeNaN();
    expect(daysUntil("tomorrow")).toBeNaN();
    expect(daysUntil("2026-6-1")).toBeNaN();
  });
});

describe("examPhase", () => {
  it("maps day counts to the five phases at every boundary", () => {
    expect(examPhase(400)).toBe("build");
    expect(examPhase(15)).toBe("build");
    expect(examPhase(14)).toBe("consolidate");
    expect(examPhase(4)).toBe("consolidate");
    expect(examPhase(3)).toBe("final");
    expect(examPhase(1)).toBe("final");
    expect(examPhase(0)).toBe("today");
    expect(examPhase(-1)).toBe("finished");
    expect(examPhase(-90)).toBe("finished");
  });
});

describe("nextExam", () => {
  const now = new Date(2026, 5, 10, 9, 0);
  it("picks the soonest exam that is today or later", () => {
    const exams = [
      { id: 1, exam_date: "2026-06-01" },
      { id: 2, exam_date: "2026-07-01" },
      { id: 3, exam_date: "2026-06-10" },
      { id: 4, exam_date: "2026-06-20" },
    ];
    expect(nextExam(exams, now)?.id).toBe(3);
    expect(
      nextExam(
        exams.filter((e) => e.id !== 3),
        now,
      )?.id,
    ).toBe(4);
  });
  it("is undefined when every exam is past or there are none", () => {
    expect(nextExam([{ exam_date: "2026-06-09" }], now)).toBeUndefined();
    expect(nextExam([], now)).toBeUndefined();
  });
});
