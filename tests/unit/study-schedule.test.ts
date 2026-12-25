import { expect, test } from "vitest";
import type { StudyTask } from "@/types/domain";
import { constraints, distribute, localDay, moveTo, ordinal, planInput, remaining, shift, shortTask } from "@/features/study/schedule";

const start = "2026-12-20";
const next = "2026-12-21";
const end = "2026-12-22";
const days = [start, next];
function task(id: number, minutes: number, patch: Partial<StudyTask> = {}): StudyTask {
  return { id, title: "Unit", description: "", order: id, estimated_minutes: minutes, task_date: start,
    priority: "medium", status: "pending", completed_at: null, ...patch };
}
test("empty and complete", () => {
  expect(distribute([], days, 20)?.progress).toBe(0);
  const result = distribute([task(1, 20, { status: "completed" })], [start], 20);
  expect(result?.progress).toBe(1);
  expect(result?.pressure).toBe(0);
  expect(result?.rows).toEqual([]);
});
test("reject invalid exam and zero study days", () => {
  for (const exam of ["2026-02-29", start, "2026-12-19", "2026-4-2", "2028-01-02", "2027-13-01"]) {
    expect(Boolean(planInput(start, 7, 60, exam, "").error)).toBe(true);
  }
  expect(Boolean(constraints(start, end, next, start).error)).toBe(true);
  expect(Boolean(planInput(start, 7, 19, end, "").error)).toBe(true);
  expect(Boolean(planInput(start, 7, 721, end, "").error)).toBe(true);
  expect(Boolean(planInput(start, 7, 20, end, end).error)).toBe(true);
});
test("validation refusals are stable i18n codes, not hardcoded sentences", () => {
  // The time-machine card translates these (`study.pressure.errors.<code>`);
  // they used to be Arabic-only strings that leaked into the English UI.
  expect(constraints(start, end, next, start).error).toBe("allRest");
  expect(constraints(start, "2027-12-31", "", "").error).toBe("periodTooLong");
  expect(constraints(start, end, start, "").error).toBe("invalidExam");
  expect(planInput(start, 7, 19, end, "").error).toBe("subjectOrDaily");
  expect(planInput(start, 7, 60, end, end).error).toBe("restDays");
});

test("exam is exclusive, duplicate rest days and Arabic digits", () => {
  expect(planInput(start, 7, 60, "٢٠٢٦-١٢-٢٢", next + "، " + next).input).toEqual({
    start_date: start, end_date: next, daily_available_minutes: 60, excluded_dates: [next], exam_dates: { "7": end },
  });
  expect(planInput(start, 7, 60, "", "").input?.end_date).toBe("2026-12-26");
});
test("local calendar near midnight, leap and DST boundaries", () => {
  expect(localDay(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  expect(localDay(new Date(2027, 0, 1, 0, 1))).toBe("2027-01-01");
  expect(shift("2024-02-28", 1)).toBe("2024-02-29");
  expect(shift("2026-03-08", 1)).toBe("2026-03-09");
  expect(ordinal("2026-11-02") - ordinal("2026-11-01")).toBe(1);
});
test("priority, deterministic tie break, skipped tasks and nonmutation", () => {
  const tasks = [task(3, 20), task(1, 20, { priority: "high" }), task(2, 20, { status: "skipped" })];
  for (const rows of [tasks, [...tasks].reverse()]) {
    expect(distribute(rows, days, 20)?.rows.map(r => [r.task.id, r.date])).toEqual([[1, start], [3, next]]);
  }
  expect(tasks.map(t => t.id)).toEqual([3, 1, 2]);
  expect(distribute([tasks[0], tasks[0]], days, 60)).toBe(null);
  expect(distribute([task(1, -5)], days, 60)).toBe(null);
});
test("capacity includes completed work and distinguishes fragmentation", () => {
  const result = distribute([task(1, 20, { status: "completed" }), task(2, 40)], days, 25);
  expect(result?.capacity).toBe(30);
  expect(result?.deficit).toBe(10);
  expect(result?.pressure).toBe(134);
  expect(distribute([task(2, 40)], days, 25)?.rows[0].date).toBe(undefined);
  expect(distribute([task(2, 40)], [], 25)?.pressure).toBe(null);
});
test("postpone respects actual load, dates, statuses and unique order", () => {
  const tasks = [task(1, 15), task(2, 10, { task_date: next, order: 9, status: "completed" })];
  expect(moveTo(tasks, 1, next, days, 25)).toEqual({ task_date: next, order: 10 });
  expect(moveTo(tasks, 1, next, days, 20)).toBe(null);
  expect(moveTo(tasks, 1, next, [start], 60)).toBe(null);
  expect(moveTo(tasks, 2, start, days, 60)).toBe(null);
});
test("15 minute filter and interrupted timer", () => {
  expect([0, 1, 15, 16].map(n => shortTask(task(1, n)))).toEqual([false, true, true, false]);
  expect(shortTask(task(1, 15, { status: "completed" }))).toBe(false);
  expect(remaining(1500000, 600000, 1500)).toBe(900);
  expect(remaining(1500000, 1700000, 1500)).toBe(0);
  expect(remaining(1500000, -1000, 1500)).toBe(1500);
});
