"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { TaskRow } from "@/features/study-plans/TaskRow";
import { CharacterAvatar } from "@/components/brand/CharacterAvatar";
import { CHARACTERS } from "@/config/characters";
import type { TodayTask } from "@/types/domain";

/**
 * The day, as the first thing on the home screen.
 *
 * The page used to open on "Welcome, <name>" over a subtitle that described
 * the page to someone already looking at it, and put the day's standing in a
 * thin bar with "2/7" set in the same size as the label beside it. A student
 * opening Baraq between classes is asking one question -- what do I do now --
 * and the answer was the smallest type on the screen.
 *
 * So the count leads, at display size, and the rest of the panel is the list
 * it summarises. The bar stays underneath it: the pair of numbers says how
 * much, the bar says how far, and the two together are read faster than
 * either alone.
 */
export function TodayPanel({
  completed,
  total,
  tasks,
}: {
  completed: number;
  total: number;
  tasks: TodayTask[];
}) {
  const t = useTranslations();
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const done = total > 0 && completed >= total;

  return (
    <Card className="p-0">
      <div className="flex flex-wrap items-end justify-between gap-4 p-5 pb-4">
        <p className="flex items-baseline gap-2">
          {/* Latin digits inside Arabic text: the app's own numerals, and
              what a student writes. Tabular so the pair does not jitter as
              tasks are ticked off. */}
          <span className="text-4xl font-bold tabular-nums leading-none text-[color:var(--color-ink)]">
            {completed}
          </span>
          <span className="text-lg font-semibold tabular-nums leading-none text-[color:var(--color-ink-soft)]">
            / {total}
          </span>
          <span className="text-sm text-[color:var(--color-ink-soft)]">
            {t("home.tasksDone")}
          </span>
        </p>
        {done ? (
          <span className="text-sm font-semibold text-[color:var(--color-success)]">
            {t("home.dayComplete")}
          </span>
        ) : null}
      </div>
      <div
        className="mx-5 h-2 overflow-hidden rounded-full bg-[color:var(--color-bg-soft)]"
        role="progressbar"
        aria-valuenow={completed}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={t("home.todayTasks")}
      >
        <div
          className="h-full rounded-full bg-[color:var(--color-accent-solid)] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-accent-solid)_78%,white),var(--color-accent-solid))] transition-[width] duration-[var(--duration-normal)]"
          style={{ width: `${pct}%` }}
        />
      </div>
      <ul className="mt-4 border-t border-[color:var(--color-border)]">
        {tasks.map((task) => (
          <TaskRow key={task.id} task={task} showPlan />
        ))}
      </ul>
    </Card>
  );
}

/**
 * What the home screen shows a student who has no plan yet -- which is every
 * student on the day they sign up, so it is the real first screen far more
 * often than the populated one is.
 *
 * It used to read "No content yet / Items will appear here once added",
 * which tells someone who has just arrived that the room is empty and not
 * how to furnish it. This names who builds the plan and what they need, and
 * carries the button that starts it.
 */
export function TodayEmpty() {
  const t = useTranslations();
  return (
    <Card className="flex flex-wrap items-center gap-x-6 gap-y-4 p-6">
      {/* Khota is who builds the plan, so Khota is who is standing here. */}
      <CharacterAvatar character={CHARACTERS.khota} size="xl" className="shrink-0" />
      <div className="flex min-w-0 flex-1 basis-64 flex-col items-start gap-3">
        <h3 className="text-lg font-bold text-[color:var(--color-ink)]">{t("home.noPlanTitle")}</h3>
        <p className="max-w-prose text-sm text-[color:var(--color-ink-soft)]">
          {t("home.noPlanBody")}
        </p>
        <Button asChild className="mt-1">
          <Link href="/characters/khota">{t("home.noPlanAction")}</Link>
        </Button>
      </div>
    </Card>
  );
}
