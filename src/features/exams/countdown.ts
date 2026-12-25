export type ExamPhase = "build" | "consolidate" | "final" | "today" | "finished";

const DAY_MS = 86_400_000;

/** `YYYY-MM-DD` to a UTC-midnight timestamp, or NaN when it is not a real calendar date. */
function civilDay(value: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(value);
  if (!match) return NaN;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  return check.getUTCFullYear() === year &&
    check.getUTCMonth() === month - 1 &&
    check.getUTCDate() === day
    ? ms
    : NaN;
}

/**
 * Whole calendar days from `now`'s local date to the exam date (negative once
 * past). Both sides are reduced to civil dates first and subtracted in UTC, so
 * a 23- or 25-hour DST day can never shift the answer by one, and the time of
 * day on `now` is irrelevant. Returns NaN for an invalid date string.
 */
export function daysUntil(examDate: string, now: Date = new Date()): number {
  const exam = civilDay(examDate);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((exam - today) / DAY_MS);
}

/** >14 build, 4-14 consolidate, 1-3 final review, 0 exam day, negative finished. */
export function examPhase(days: number): ExamPhase {
  if (days < 0) return "finished";
  if (days === 0) return "today";
  if (days <= 3) return "final";
  if (days <= 14) return "consolidate";
  return "build";
}

/** The soonest exam that is today or later, or undefined. */
export function nextExam<T extends { exam_date: string }>(
  exams: readonly T[],
  now: Date = new Date(),
): T | undefined {
  return exams
    .filter((exam) => daysUntil(exam.exam_date, now) >= 0)
    .sort((a, b) => a.exam_date.localeCompare(b.exam_date))[0];
}

/** Local `YYYY-MM-DD` for `now`, used as the date input's minimum. */
export function localIsoDay(now: Date = new Date()): string {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}
