"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { FileText, Plus, Sparkles } from "lucide-react";
import { useProjects } from "@/features/projects/hooks/useProjects";
import { CreateProjectDialog } from "@/features/projects/components/CreateProjectDialog";
import type { Project, ProjectStatus } from "@/types/domain";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";
import { StaggerIn, StaggerItem } from "@/components/motion/FadeIn";
import { ListHero } from "@/components/lists/ListHero";
import { FilterChips, type FilterOption } from "@/components/lists/FilterChips";
import { SpineCard } from "@/components/lists/SpineCard";
import { MetaStat, StatusDot } from "@/components/lists/MetaStat";
import { detailHref } from "@/lib/routing/detail-href";

type Filter = "all" | ProjectStatus;

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

/** The colour the student chose for the project, else one that says its status. */
function spineColor(project: Project): string {
  if (project.color && HEX_COLOR.test(project.color)) return project.color;
  return project.status === "active" ? "var(--color-accent-solid)" : "var(--color-ink-faint)";
}

export default function ProjectsPage() {
  const t = useTranslations();
  const format = useFormatter();
  // `relativeTime` needs a "now" to count from. Without one next-intl falls back
  // to `new Date()` and reports ENVIRONMENT_FALLBACK, because the server and the
  // browser would each pick a different instant. `useNow` holds one instant in
  // state, and the minute-long interval moves "just now" on to "1 minute ago"
  // while the page stays open. The list only renders after its query resolves in
  // the browser, so there is no server markup for this value to disagree with.
  const now = useNow({ updateInterval: 60_000 });
  const projects = useProjects();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");

  const items = projects.data?.items ?? [];
  const active = items.filter((project) => project.status === "active").length;
  const archived = items.length - active;
  const options: FilterOption<Filter>[] = [
    { value: "all", label: t("lists.all"), count: items.length },
    ...(active > 0
      ? [{ value: "active" as const, label: t("projects.status.active"), count: active }]
      : []),
    ...(archived > 0
      ? [{ value: "archived" as const, label: t("projects.status.archived"), count: archived }]
      : []),
  ];
  const visible = filter === "all" ? items : items.filter((project) => project.status === filter);

  const newProject = (
    <Button onClick={() => setOpen(true)}>
      <Plus className="size-4" aria-hidden="true" />
      {t("projects.newProject")}
    </Button>
  );

  return (
    <div>
      <ListHero
        title={t("projects.title")}
        summary={
          items.length > 0
            ? t("lists.projects.summary", { total: items.length, active })
            : t("projects.subtitle")
        }
        accent="var(--color-accent-solid)"
        actions={newProject}
      />

      {projects.isPending ? (
        <LoadingState label={t("common.loading")} />
      ) : projects.isError ? (
        <ErrorState
          title={t("errors.UNKNOWN")}
          retryLabel={t("common.retry")}
          onRetry={() => projects.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          title={t("projects.emptyTitle")}
          description={t("projects.emptyDescription")}
          action={newProject}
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
              {t("lists.projects.noMatch")}
            </p>
          ) : (
            <StaggerIn
              key={filter}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            >
              {visible.map((project, index) => (
                <StaggerItem key={project.public_id} className="h-full">
                  <SpineCard
                    href={detailHref("projects", project.public_id)}
                    accent={spineColor(project)}
                    index={index}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <h2
                        dir="auto"
                        className="line-clamp-2 text-lg leading-snug font-bold text-[color:var(--color-ink)]"
                      >
                        {project.title}
                      </h2>
                      <StatusDot color={spineColor(project)}>
                        {t(`projects.status.${project.status}`)}
                      </StatusDot>
                    </div>
                    {project.goal ? (
                      <p
                        dir="auto"
                        className="line-clamp-2 text-sm text-[color:var(--color-ink-soft)]"
                      >
                        {project.goal}
                      </p>
                    ) : null}
                    <div className="mt-auto flex flex-col gap-2 pt-2">
                      <div className="flex flex-wrap gap-x-4 gap-y-1">
                        <MetaStat icon={FileText}>
                          {t("lists.projects.sources", { count: project.source_count })}
                        </MetaStat>
                        <MetaStat icon={Sparkles}>
                          {t("lists.projects.tasks", { count: project.ai_job_count })}
                        </MetaStat>
                      </div>
                      <time
                        dateTime={project.updated_at}
                        className="text-xs text-[color:var(--color-ink-faint)]"
                      >
                        {t("lists.updated", {
                          when: format.relativeTime(new Date(project.updated_at), now),
                        })}
                      </time>
                    </div>
                  </SpineCard>
                </StaggerItem>
              ))}
            </StaggerIn>
          )}
        </>
      )}

      <CreateProjectDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}
