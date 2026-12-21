"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useTodayPlan } from "@/features/study-plans/hooks/useStudyPlans";
import { TaskRow } from "@/features/study-plans/TaskRow";
import { QuickFilter } from "@/features/study/QuickFilter";
import { FocusTimer } from "@/features/study/FocusTimer";
import { shortTask } from "@/features/study/schedule";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Progress } from "@/components/ui/Progress";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";

export default function KhotaTodayPage() {
  const t = useTranslations();
  const today = useTodayPlan();
  const [quick, setQuick] = useState(false);

  if (today.isPending) return <LoadingState label={t("common.loading")} />;
  if (today.isError || !today.data) {
    return (
      <ErrorState
        title={t("errors.UNKNOWN")}
        retryLabel={t("common.retry")}
        onRetry={() => today.refetch()}
      />
    );
  }

  const { summary } = today.data;
  const tasks = quick ? today.data.tasks.filter(shortTask) : today.data.tasks;

  return (
    <div>
      <PageHeader title={t("studyPlans.today.title")} description={today.data.date} />

      {today.data.tasks.length > 0 ? (
        <QuickFilter
          active={quick}
          count={tasks.length}
          onToggle={() => setQuick((value) => !value)}
        />
      ) : null}

      {tasks.length === 0 ? (
        <EmptyState
          title={quick ? t("study.quick.empty") : t("studyPlans.today.empty")}
          description={t("emptyStates.generic.description")}
        />
      ) : (
        <Card className="p-0">
          <div className="border-b border-[color:var(--color-border)] p-5">
            <Progress
              value={summary.completed_tasks}
              max={Math.max(summary.total_tasks, 1)}
              label={t("studyPlans.progress", {
                completed: summary.completed_tasks,
                total: summary.total_tasks,
              })}
            />
          </div>
          <ul>
            {tasks.map((task) => (
              <TaskRow key={task.id} task={task} showPlan />
            ))}
          </ul>
        </Card>
      )}

      <div className="mt-6 max-w-md">
        <FocusTimer />
      </div>
    </div>
  );
}
