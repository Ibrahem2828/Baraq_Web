import type { StudyTask } from "@/types/domain";

const dayMs = 86400000;

export function ascii(value: string) {
  return value.trim().replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) & 15));
}

// Read local calendar fields once. Arithmetic below uses civil dates, never elapsed local hours.
export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

export function ordinal(value: string) {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d\d-\d\d$/.test(value)) return NaN;
  const ms = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === value
    ? ms / dayMs
    : NaN;
}

export function shift(value: string, amount: number) {
  const d = ordinal(value) + amount;
  return Number.isInteger(d) && Math.abs(d) < 4000000
    ? new Date(d * dayMs).toISOString().slice(0, 10)
    : "";
}

/**
 * Validation refusals are stable codes, not sentences: the views translate
 * them (`study.pressure.errors.<code>`), so an English learner never meets an
 * Arabic-only validation message (and an Arabic learner never an English one).
 */
export type ScheduleError = "invalidExam" | "periodTooLong" | "restDays" | "allRest" | "subjectOrDaily";

export function constraints(start: string, end: string, examText: string, restText: string) {
  const exam = ascii(examText);
  const last = exam ? shift(exam, -1) : end;
  const length = ordinal(last) - ordinal(start) + 1;
  if (!Number.isInteger(length) || length <= 0 || last > end || !Number.isFinite(ordinal(end)))
    return { error: "invalidExam" as const };
  if (length > 181) return { error: "periodTooLong" as const };
  const rests = Array.from(
    new Set(
      ascii(restText)
        .split(/[\s,،]+/)
        .filter(Boolean),
    ),
  ).sort();
  if (rests.length > 60 || rests.some((d) => !Number.isFinite(ordinal(d)) || d < start || d > last))
    return { error: "restDays" as const };
  const days = Array.from({ length }, (_, i) => shift(start, i)).filter((d) => !rests.includes(d));
  if (!days.length) return { error: "allRest" as const };
  return { days, rests, exam, start, last };
}

export function planInput(
  today: string,
  subject: number,
  daily: number,
  examText: string,
  restText: string,
) {
  if (
    !Number.isSafeInteger(subject) ||
    subject < 1 ||
    !Number.isInteger(daily) ||
    daily < 20 ||
    daily > 720
  )
    return { error: "subjectOrDaily" as const };
  const range = constraints(today, shift(today, examText.trim() ? 180 : 6), examText, restText);
  if (!range.days) return { error: range.error };
  return {
    input: {
      start_date: today,
      end_date: range.last,
      daily_available_minutes: daily,
      excluded_dates: range.rests,
      exam_dates: range.exam ? { [String(subject)]: range.exam } : {},
    },
  };
}

export function shortTask(task: StudyTask) {
  return (
    (task.status === "pending" || task.status === "in_progress") &&
    Number.isInteger(task.estimated_minutes) &&
    task.estimated_minutes > 0 &&
    task.estimated_minutes <= 15
  );
}

export function remaining(end: number, now: number, limit: number) {
  return Math.min(limit, Math.max(0, Math.ceil((end - now) / 1000)));
}

export function distribute(tasks: StudyTask[], days: string[], daily: number) {
  if (
    !Number.isInteger(daily) ||
    daily < 15 ||
    daily > 720 ||
    days.length > 181 ||
    days.some((day, i) => !Number.isFinite(ordinal(day)) || (i > 0 && day <= days[i - 1])) ||
    new Set(tasks.map((t) => t.id)).size !== tasks.length ||
    tasks.some(
      (t) =>
        !Number.isSafeInteger(t.id) ||
        t.id <= 0 ||
        !Number.isFinite(ordinal(t.task_date)) ||
        !Number.isSafeInteger(t.order) ||
        t.order < 0 ||
        t.order >= 2147483647 ||
        !Number.isInteger(t.estimated_minutes) ||
        t.estimated_minutes <= 0 ||
        t.estimated_minutes > 100000 ||
        !["high", "medium", "low"].includes(t.priority) ||
        !["pending", "in_progress", "completed", "skipped"].includes(t.status),
    )
  )
    return null;
  const available = days.map((day) => {
    const used = tasks
      .filter((t) => t.task_date === day && t.status === "completed")
      .reduce((n, t) => n + t.estimated_minutes, 0);
    return { day, left: Math.max(0, daily - used) };
  });
  const capacity = available.reduce((n, slot) => n + slot.left, 0);
  const rank = ["high", "medium", "low"];
  const pending = tasks
    .filter((t) => t.status === "pending" || t.status === "in_progress")
    .sort(
      (a, b) =>
        Number(b.status === "in_progress") - Number(a.status === "in_progress") ||
        rank.indexOf(a.priority) - rank.indexOf(b.priority) ||
        b.estimated_minutes - a.estimated_minutes ||
        ordinal(a.task_date) - ordinal(b.task_date) ||
        a.order - b.order ||
        a.id - b.id,
    );
  const demand = pending.reduce((n, t) => n + t.estimated_minutes, 0);
  const rows = pending.map((task) => {
    const slot = available.find((s) => s.left >= task.estimated_minutes);
    if (slot) slot.left -= task.estimated_minutes;
    return { task, date: slot?.day };
  });
  const done = tasks.filter((t) => t.status === "completed").length;
  return {
    rows,
    demand,
    capacity,
    deficit: Math.max(0, demand - capacity),
    pressure: capacity > 0 ? Math.ceil((demand * 100) / capacity) : demand ? null : 0,
    progress: tasks.length ? done / tasks.length : 0,
  };
}

// Single moves check actual destination load, including tasks not moved yet.
export function moveTo(
  tasks: StudyTask[],
  id: number,
  date: string,
  days: string[],
  daily: number,
) {
  const task = tasks.find((t) => t.id === id);
  if (
    !task ||
    task.task_date === date ||
    !days.includes(date) ||
    !["pending", "in_progress"].includes(task.status) ||
    !distribute(tasks, days, daily)
  )
    return null;
  const at = tasks.filter((t) => t.task_date === date);
  const used = at.reduce((n, t) => n + (t.status === "skipped" ? 0 : t.estimated_minutes), 0);
  const order = at.reduce((max, t) => Math.max(max, t.order), 0) + 1;
  return used + task.estimated_minutes <= daily && order < 2147483647
    ? { task_date: date, order }
    : null;
}
