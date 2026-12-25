"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Gauge } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Progress } from "@/components/ui/Progress";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";
import { cn } from "@/lib/utils/cn";
import type { StudyPlan } from "@/types/domain";
import { useUpdateStudyTask } from "@/features/study-plans/hooks/useStudyPlans";
import { ascii, constraints, distribute, localDay, moveTo, shift } from "./schedule";

/**
 * The time machine: "if the exam is on this day and I can study this long,
 * does the plan fit?" Computed entirely in the browser from the plan's own
 * tasks. Nothing changes until the learner saves a single task move.
 */
export function ExamPressure({ plan }: { plan: StudyPlan }) {
  const t = useTranslations("study.pressure");
  const errorMessage = useApiErrorMessage();
  const update = useUpdateStudyTask();
  const tasks = useMemo(() => plan.tasks ?? [], [plan.tasks]);
  const [exam, setExam] = useState("");
  const [rest, setRest] = useState("");
  const [minutes, setMinutes] = useState(
    String(Math.max(15, Math.min(720, plan.daily_study_minutes || 60))),
  );
  const [selected, setSelected] = useState<number | null>(null);
  const [target, setTarget] = useState("");
  const [saved, setSaved] = useState<string | null>(null);

  const today = localDay();
  const from = today > plan.start_date ? today : plan.start_date;
  const range = constraints(from, plan.end_date, exam, rest);
  const days = range.days ?? [];
  const daily = Number(minutes);
  const minutesValid = Number.isInteger(daily) && daily >= 15 && daily <= 720;
  const result = minutesValid ? distribute(tasks, days, daily) : null;
  const chosen = tasks.find((task) => task.id === selected);
  const payload =
    chosen && minutesValid ? moveTo(tasks, chosen.id, ascii(target), days, daily) : null;
  const editable = plan.status === "active" || plan.status === "draft";
  const pressure = result?.pressure ?? null;
  const tight = pressure === null || pressure > 100;

  if (tasks.length === 0) return null;

  return (
    <Card className="mb-6 flex flex-col gap-4">
      <div className="flex items-center gap-2 text-[color:var(--color-ink)]">
        <Gauge className="size-5 text-[color:var(--color-accent)]" aria-hidden="true" />
        <h2 className="text-lg font-bold">{t("title")}</h2>
      </div>
      <p className="text-sm text-[color:var(--color-ink-soft)]">
        {t("intro", { from, to: plan.end_date })}
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          label={t("exam")}
          dir="ltr"
          placeholder="YYYY-MM-DD"
          maxLength={10}
          value={exam}
          onChange={(event) => setExam(event.target.value)}
        />
        <Input
          label={t("rest")}
          dir="ltr"
          placeholder="YYYY-MM-DD, YYYY-MM-DD"
          value={rest}
          onChange={(event) => setRest(event.target.value)}
        />
        <Input
          label={t("daily")}
          type="number"
          min={15}
          max={720}
          step={5}
          value={minutes}
          error={minutesValid ? undefined : t("dailyInvalid")}
          onChange={(event) => setMinutes(event.target.value)}
        />
      </div>

      {!range.days ? (
        <p role="alert" className="text-sm text-[color:var(--color-destructive)]">
          {t(`errors.${range.error}`)}
        </p>
      ) : !result ? (
        <p className="text-sm text-[color:var(--color-ink-soft)]">{t("recheck")}</p>
      ) : result.rows.length === 0 ? (
        <p className="text-sm text-[color:var(--color-ink-soft)]">{t("nothingPending")}</p>
      ) : (
        <>
          <p aria-live="polite" className="text-sm text-[color:var(--color-ink)]">
            {t("demandCapacity", { demand: result.demand, capacity: result.capacity })}
          </p>
          <Progress
            value={Math.min(100, pressure ?? 100)}
            label={pressure === null ? t("noTime") : t("pressure", { percent: pressure })}
            className={cn(
              tight && "[&_[role=progressbar]>div]:bg-[color:var(--color-destructive)]",
            )}
          />
          {result.deficit > 0 ? (
            <p className="text-sm font-semibold text-[color:var(--color-destructive)]">
              {t("deficit", { minutes: result.deficit })}
            </p>
          ) : (
            <p className="text-sm font-semibold text-[color:var(--color-success)]">{t("fits")}</p>
          )}

          <ul className="flex flex-col gap-2">
            {result.rows.map(({ task, date }) => (
              <li key={task.id}>
                <button
                  type="button"
                  aria-pressed={selected === task.id}
                  disabled={!editable}
                  onClick={() => {
                    setSelected(task.id);
                    setTarget(date ?? "");
                    setSaved(null);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-[var(--radius-md)] border px-3 py-2 text-start text-sm transition-colors",
                    selected === task.id
                      ? "border-[color:var(--color-accent-solid)] bg-[color:var(--color-accent-solid)]/10"
                      : "border-[color:var(--color-border)] hover:border-[color:var(--color-border-strong)]",
                  )}
                >
                  <span className="min-w-0 truncate font-medium text-[color:var(--color-ink)]">
                    {task.title}
                  </span>
                  <span
                    dir="ltr"
                    className="shrink-0 text-xs text-[color:var(--color-ink-soft)] tabular-nums"
                  >
                    {date ?? t("doesNotFit")}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {chosen && editable ? (
            <div className="message-in flex flex-col gap-3 rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] p-4">
              <p className="text-sm font-semibold text-[color:var(--color-ink)]">
                {t("currentDate", { title: chosen.title, date: chosen.task_date })}
              </p>
              <div className="flex flex-wrap items-end gap-3">
                <Input
                  label={t("newDate")}
                  dir="ltr"
                  placeholder="YYYY-MM-DD"
                  maxLength={10}
                  value={target}
                  onChange={(event) => {
                    setTarget(event.target.value);
                    setSaved(null);
                  }}
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    const next = days.find(
                      (day) =>
                        day >= shift(chosen.task_date, 1) &&
                        moveTo(tasks, chosen.id, day, days, daily),
                    );
                    setTarget(next ?? "");
                  }}
                >
                  {t("postpone")}
                </Button>
                <Button
                  disabled={!payload}
                  loading={update.isPending}
                  onClick={() => {
                    if (!payload) return;
                    update.mutate(
                      { id: chosen.id, patch: payload },
                      {
                        onSuccess: () => {
                          setSaved(payload.task_date);
                          setSelected(null);
                        },
                      },
                    );
                  }}
                >
                  {t("save")}
                </Button>
              </div>
              {!payload ? (
                <p className="text-xs text-[color:var(--color-ink-soft)]">{t("pickValid")}</p>
              ) : null}
              {update.isError ? (
                <p role="alert" className="text-xs text-[color:var(--color-destructive)]">
                  {errorMessage(update.error)}
                </p>
              ) : null}
            </div>
          ) : null}
          {saved ? (
            <p role="status" className="message-in text-sm text-[color:var(--color-success)]">
              {t("saved", { date: saved })}
            </p>
          ) : null}
        </>
      )}
    </Card>
  );
}
