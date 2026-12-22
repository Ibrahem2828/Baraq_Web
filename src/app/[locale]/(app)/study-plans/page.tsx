"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { CalendarDays, FolderKanban } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { CHARACTERS } from "@/config/characters";
import { useStudyPlans } from "@/features/study-plans/hooks/useStudyPlans";
import type { StudyPlan, StudyPlanStatus } from "@/types/domain";
import { Button } from "@/components/ui/Button";
import { Progress } from "@/components/ui/Progress";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";
import { StaggerIn, StaggerItem } from "@/components/motion/FadeIn";
import { ListHero } from "@/components/lists/ListHero";
import { FilterChips, type FilterOption } from "@/components/lists/FilterChips";
import { SpineCard } from "@/components/lists/SpineCard";
import { MetaStat, StatusDot } from "@/components/lists/MetaStat";
import { detailHref } from "@/lib/routing/detail-href";

type Filter = "all" | StudyPlanStatus;

const STATUSES: StudyPlanStatus[] = ["active", "draft", "completed", "cancelled"];

// A plan is Khota's work, so one in progress wears his red; finished plans go
// green and cancelled ones fade.
const SPINE: Record<StudyPlanStatus, string> = {
  draft: "var(--color-border-strong)",
  active: "var(--color-character-khota)",
  completed: "var(--color-success)",
  cancelled: "var(--color-ink-faint)",
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from today to the plan's last day (negative once it has passed). */
function daysUntil(endDate: string): number {
  const end = new Date(`${endDate}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((end.getTime() - today.getTime()) / DAY_MS);
}

/**
 * A read-only, cross-project browse of every study plan the user owns. Per
 * 04_WEB_APP.md §4/§11, no plan (manual or AI-generated) may be created
 * without a Project in context, so creating one happens inside a project's
 * workspace (Khota's hub, reached via `/characters/khota`).
 */
export default function StudyPlansPage() {
  const t = useTranslations();
  const format = useFormatter();
  const plans = useStudyPlans();
  const [filter, setFilter] = useState<Filter>("all");

  const items = plans.data?.items ?? [];
  const countOf = (status: StudyPlanStatus) =>
    items.filter((plan) => plan.status === status).length;
  const options: FilterOption<Filter>[] = [
    { value: "all", label: t("lists.all"), count: items.length },
    ...STATUSES.filter((status) => countOf(status) > 0).map((status) => ({
      value: status,
      label: t(`studyPlans.status.${status}`),
      count: countOf(status),
    })),
  ];
  const visible = filter === "all" ? items : items.filter((plan) => plan.status === filter);

  const dayLabel = (plan: StudyPlan): string | null => {
    if (plan.status !== "active") return null;
    const days = daysUntil(plan.end_date);
    if (days > 0) return t("lists.plans.daysLeft", { days });
    return days === 0 ? t("lists.plans.endsToday") : t("lists.plans.ended");
  };

  const toProjects = (
    <Button asChild>
      <Link href="/projects">
        <FolderKanban className="size-4" aria-hidden="true" />
        {t("studyPlans.goToProject")}
      </Link>
    </Button>
  );

  return (
    <div>
      <ListHero
        title={t("studyPlans.title")}
        summary={
          items.length > 0
            ? t("lists.plans.summary", { total: items.length, active: countOf("active") })
            : t("studyPlans.subtitle")
        }
        accent="var(--color-character-khota)"
        character={CHARACTERS.khota}
        actions={toProjects}
      />

      {plans.isPending ? (
        <LoadingState label={t("common.loading")} />
      ) : plans.isError ? (
        <ErrorState
          title={t("errors.UNKNOWN")}
          retryLabel={t("common.retry")}
          onRetry={() => plans.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={t("emptyStates.studyPlans.title")}
          description={t("emptyStates.studyPlans.description")}
          action={
            <Button asChild>
              <Link href="/projects">{t("studyPlans.goToProject")}</Link>
            </Button>
          }
        />
      ) : (
        <>
          <FilterChips
            label={t("lists.filterLabel")}
            value={filter}
            onChange={setFilter}
            options={options}
          />
          {visible.length === 0 ? (
            <p className="py-10 text-center text-sm text-[color:var(--color-ink-soft)]">
              {t("lists.plans.noMatch")}
            </p>
          ) : (
            <StaggerIn
              key={filter}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {visible.map((plan, index) => {
                const remaining = dayLabel(plan);
                return (
                  <StaggerItem key={plan.id} className="h-full">
                    <SpineCard
                      href={detailHref("study-plans", plan.id)}
                      accent={SPINE[plan.status]}
                      index={index}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <h3
                          dir="auto"
                          className="line-clamp-2 text-lg leading-snug font-bold text-[color:var(--color-ink)]"
                        >
                          {plan.title}
                        </h3>
                        <StatusDot color={SPINE[plan.status]}>
                          {t(`studyPlans.status.${plan.status}`)}
                        </StatusDot>
                      </div>
                      <Progress
                        className="mt-auto pt-2"
                        value={plan.completed_tasks}
                        max={Math.max(plan.total_tasks, 1)}
                        label={t("lists.plans.tasksDone", {
                          completed: plan.completed_tasks,
                          total: plan.total_tasks,
                        })}
                      />
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                        <MetaStat icon={CalendarDays}>
                          {t("lists.plans.range", {
                            start: format.dateTime(new Date(`${plan.start_date}T00:00:00`), {
                              month: "short",
                              day: "numeric",
                            }),
                            end: format.dateTime(new Date(`${plan.end_date}T00:00:00`), {
                              month: "short",
                              day: "numeric",
                            }),
                          })}
                        </MetaStat>
                        {remaining ? (
                          <span className="text-sm font-semibold text-[color:var(--color-ink)]">
                            {remaining}
                          </span>
                        ) : null}
                      </div>
                    </SpineCard>
                  </StaggerItem>
                );
              })}
            </StaggerIn>
          )}
        </>
      )}
    </div>
  );
}
