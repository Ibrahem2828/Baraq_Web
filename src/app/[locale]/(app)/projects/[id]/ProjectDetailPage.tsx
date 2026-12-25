"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations, useLocale } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "@/lib/query/keys";
import {
  useProject,
  useArchiveProject,
  useRestoreProject,
  useProjectActivity,
  useUpdateProject,
  useDeleteProject,
} from "@/features/projects/hooks/useProjects";
import {
  ProjectSubjectSelect,
  subjectIdFromValue,
} from "@/features/projects/components/ProjectSubjectSelect";
import { ProjectCatalogSuggestion } from "@/features/catalog/components/ProjectCatalogSuggestion";
import { ProjectSourcesPanel } from "@/features/projects/components/ProjectSourcesPanel";
import { ProjectCharactersPanel } from "@/features/projects/components/ProjectCharactersPanel";
import { ProjectArtifactsPanel } from "@/features/projects/components/ProjectArtifactsPanel";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";

export function ProjectDetailPage({ id }: { id: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const project = useProject(id);
  const archiveProject = useArchiveProject();
  const restoreProject = useRestoreProject();
  const activity = useProjectActivity(id);
  const updateProject = useUpdateProject(id);
  const deleteProject = useDeleteProject();
  const router = useRouter();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const queryClient = useQueryClient();

  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);

  if (project.isPending) return <LoadingState label={t("common.loading")} />;
  if (project.isError || !project.data) {
    return (
      <ApiErrorState error={project.error} onRetry={() => project.refetch()} />
    );
  }

  const data = project.data;
  const isActive = data.status === "active";

  const timelineContent = activity.isPending ? (
    <LoadingState label={t("common.loading")} />
  ) : activity.isError ? (
    <ApiErrorState error={activity.error} onRetry={() => activity.refetch()} />
  ) : activity.data.items.length === 0 ? (
    <EmptyState
      title={t("emptyStates.generic.title")}
      description={t("emptyStates.generic.description")}
    />
  ) : (
    <ol className="flex flex-col gap-4 border-s-2 border-[color:var(--color-border)] ps-4">
      {activity.data.items.map((entry) => (
        <li key={entry.id} className="flex flex-col gap-1">
          <span className="text-sm font-medium text-[color:var(--color-ink)]">
            {(() => {
              // Message keys can't contain literal dots (next-intl
              // treats "a.b" in a key as nested path segments, not a
              // flat key) — the backend's real `event_type` values are
              // dotted (e.g. "project.created"), so translate through
              // an underscore form instead.
              const key = `projects.activityEvents.${entry.event_type.replaceAll(".", "_")}`;
              return t.has(key) ? t(key) : entry.event_type;
            })()}
            {entry.actor_name ? ` · ${entry.actor_name}` : ""}
          </span>
          <span className="text-xs text-[color:var(--color-ink-faint)]">
            {new Intl.DateTimeFormat(locale, {
              dateStyle: "medium",
              timeStyle: "short",
            }).format(new Date(entry.created_at))}
          </span>
        </li>
      ))}
    </ol>
  );

  return (
    <div>
      <PageHeader
        title={data.title}
        description={data.goal ?? undefined}
        actions={
          <>
            <Badge variant={isActive ? "success" : "neutral"}>
              {t(`projects.status.${data.status}`)}
            </Badge>
            <Button
              variant="outline"
              className="text-[color:var(--color-destructive)]"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {t("common.delete")}
            </Button>
            {isActive ? (
              <Button variant="outline" onClick={() => setArchiveConfirmOpen(true)}>
                {t("projects.archive")}
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setRestoreConfirmOpen(true)}>
                {t("projects.restore")}
              </Button>
            )}
          </>
        }
      />

      <ProjectCatalogSuggestion projectId={data.public_id} />

      <div className="mb-6 sm:max-w-sm">
        <ProjectSubjectSelect
          value={data.subject ? String(data.subject) : ""}
          disabled={!isActive || updateProject.isPending}
          onChange={(event) =>
            updateProject.mutate(
              { subject: subjectIdFromValue(event.target.value) },
              // Source capabilities depend on the project's subject.
              {
                onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.sources.all }),
              },
            )
          }
        />
      </div>

      <Tabs
        items={[
          {
            value: "sources",
            label: t("workspace.tabs.sources"),
            content: <ProjectSourcesPanel projectId={data.public_id} />,
          },
          {
            value: "characters",
            label: t("workspace.tabs.characters"),
            content: <ProjectCharactersPanel projectId={data.public_id} />,
          },
          {
            value: "artifacts",
            label: t("workspace.tabs.artifacts"),
            content: <ProjectArtifactsPanel projectId={data.public_id} />,
          },
          {
            value: "timeline",
            label: t("workspace.tabs.timeline"),
            content: <Card>{timelineContent}</Card>,
          },
        ]}
      />

      <ConfirmationDialog
        open={archiveConfirmOpen}
        onOpenChange={setArchiveConfirmOpen}
        title={t("projects.archiveConfirmTitle")}
        description={t("projects.archiveConfirmDescription")}
        confirmLabel={t("common.confirm")}
        cancelLabel={t("common.cancel")}
        destructive
        loading={archiveProject.isPending}
        onConfirm={() =>
          archiveProject.mutate(data.public_id, { onSettled: () => setArchiveConfirmOpen(false) })
        }
      />
      <ConfirmationDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={t("common.deleteConfirmTitle")}
        description={t("common.deleteConfirmDescription")}
        confirmLabel={t("common.delete")}
        cancelLabel={t("common.cancel")}
        destructive
        loading={deleteProject.isPending}
        onConfirm={() =>
          deleteProject.mutate(data.public_id, {
            onSuccess: () => router.replace("/projects"),
            onSettled: () => setDeleteOpen(false),
          })
        }
      />
      <ConfirmationDialog
        open={restoreConfirmOpen}
        onOpenChange={setRestoreConfirmOpen}
        title={t("projects.restoreConfirmTitle")}
        confirmLabel={t("common.confirm")}
        cancelLabel={t("common.cancel")}
        loading={restoreProject.isPending}
        onConfirm={() =>
          restoreProject.mutate(data.public_id, { onSettled: () => setRestoreConfirmOpen(false) })
        }
      />
    </div>
  );
}
