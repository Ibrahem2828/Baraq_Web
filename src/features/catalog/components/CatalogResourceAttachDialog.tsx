"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";
import { useToast } from "@/components/feedback/Toast";
import { useProjects } from "@/features/projects/hooks/useProjects";
import { useAttachCatalogResources } from "../hooks/useCatalog";
import { resourceTitle } from "../names";
import type { CatalogResource } from "@/types/domain";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Select";

/** Adds one hosted catalogue resource to a project the student chooses. */
export function CatalogResourceAttachDialog({
  open,
  onOpenChange,
  subjectId,
  resource,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjectId: number;
  resource: CatalogResource | null;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const { toast } = useToast();
  const errorMessage = useApiErrorMessage();
  const projects = useProjects({ status: "active" });
  const projectItems = projects.data?.items ?? [];
  const [projectId, setProjectId] = useState("");
  const [projectError, setProjectError] = useState(false);
  const attach = useAttachCatalogResources(projectId);

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setProjectId("");
      setProjectError(false);
    }
    onOpenChange(next);
  };

  const submit = () => {
    if (!resource) return;
    if (!projectId) {
      setProjectError(true);
      return;
    }
    attach.mutate(
      { subject_id: subjectId, resource_ids: [resource.id] },
      {
        onSuccess: (result) => {
          toast({
            title: t("catalog.attachSuccess", {
              count: result.added.length + result.existing.length,
            }),
            variant: "success",
          });
          handleOpenChange(false);
        },
        onError: (error) => toast({ title: errorMessage(error), variant: "error" }),
      },
    );
  };

  return (
    <Modal
      open={open && resource !== null}
      onOpenChange={handleOpenChange}
      title={t("catalog.addResourceToProject")}
      description={resource ? resourceTitle(locale, resource) : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={() => handleOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={submit}
            loading={attach.isPending}
            disabled={projects.isSuccess && projectItems.length === 0}
          >
            {t("catalog.addToProjectSubmit")}
          </Button>
        </>
      }
    >
      {projects.isPending ? (
        <p className="text-sm text-[color:var(--color-ink-soft)]">{t("common.loading")}</p>
      ) : projects.isError ? (
        <p role="alert" className="text-sm text-[color:var(--color-destructive)]">
          {errorMessage(projects.error)}
        </p>
      ) : projectItems.length === 0 ? (
        <p role="alert" className="text-sm leading-6 text-[color:var(--color-ink-soft)]">
          {t("catalog.noProjects")}
        </p>
      ) : (
        <Select
          label={t("catalog.projectLabel")}
          placeholder={t("catalog.projectPlaceholder")}
          value={projectId}
          onChange={(event) => {
            setProjectId(event.target.value);
            setProjectError(false);
          }}
          options={projectItems.map((project) => ({
            value: project.public_id,
            label: project.title,
          }))}
          error={projectError ? t("catalog.projectRequired") : undefined}
        />
      )}
    </Modal>
  );
}
