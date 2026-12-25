"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, Upload } from "lucide-react";
import { queryKeys } from "@/lib/query/keys";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";
import { useToast } from "@/components/feedback/Toast";
import { useAttachCatalogResources } from "../hooks/useCatalog";
import { resourceTitle } from "../names";
import { UploadSourceDialog } from "@/features/sources/components/UploadSourceDialog";
import type { CatalogResource, ProjectCatalogSuggestionPayload } from "@/types/domain";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

/**
 * The resource picker shown after accepting the "add this Damascus University
 * subject to your project?" suggestion. Hosted resources are added by
 * reference (no copy); link-only resources link to the official record and
 * let the student upload their own copy.
 */
export function CatalogAttachDialog({
  open,
  onOpenChange,
  projectId,
  suggestion,
  onAttached,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  suggestion: ProjectCatalogSuggestionPayload;
  onAttached?: () => void;
}) {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const errorMessage = useApiErrorMessage();
  const attach = useAttachCatalogResources(projectId);

  const hosted = suggestion.resources.filter((resource) => resource.is_hosted);
  const linkOnly = suggestion.resources.filter((resource) => !resource.is_hosted);

  // `null` means "the default selection" (every hosted resource).
  const [selected, setSelected] = useState<number[] | null>(null);
  const [uploadResource, setUploadResource] = useState<CatalogResource | null>(null);
  const effectiveSelected = selected ?? hosted.map((resource) => resource.id);

  const handleOpenChange = (next: boolean) => {
    if (!next) setSelected(null);
    onOpenChange(next);
  };

  const toggle = (id: number) => {
    setSelected((current) => {
      const base = current ?? hosted.map((resource) => resource.id);
      return base.includes(id) ? base.filter((item) => item !== id) : [...base, id];
    });
  };

  const subjectName =
    locale === "en" && suggestion.subject.name_en
      ? suggestion.subject.name_en
      : suggestion.subject.name_ar;

  const handleAttach = () => {
    if (effectiveSelected.length === 0) return;
    attach.mutate(
      { subject_id: suggestion.subject.id, resource_ids: effectiveSelected },
      {
        onSuccess: (result) => {
          toast({
            title: t("catalog.attachSuccess", {
              count: result.added.length + result.existing.length,
            }),
            variant: "success",
          });
          handleOpenChange(false);
          onAttached?.();
        },
        onError: (error) => toast({ title: errorMessage(error), variant: "error" }),
      },
    );
  };

  return (
    <>
      <Modal
        open={open}
        onOpenChange={handleOpenChange}
        title={t("catalog.attachDialogTitle", { subject: subjectName })}
        description={t("catalog.attachDialogDescription")}
        className="w-[min(94vw,40rem)]"
        footer={
          <>
            <Button variant="ghost" onClick={() => handleOpenChange(false)}>
              {t("common.cancel")}
            </Button>
            {hosted.length > 0 ? (
              <Button
                onClick={handleAttach}
                loading={attach.isPending}
                disabled={effectiveSelected.length === 0}
              >
                {t("catalog.submitAttach", { count: effectiveSelected.length })}
              </Button>
            ) : null}
          </>
        }
      >
        <div className="flex flex-col gap-4">
          {hosted.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-[color:var(--color-ink)]">
                {t("catalog.hostedResources")}
              </h3>
              <ul className="flex flex-col gap-2">
                {hosted.map((resource) => {
                  const checked = effectiveSelected.includes(resource.id);
                  return (
                    <li key={resource.id}>
                      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-border)] p-3 transition-colors has-[:checked]:border-[color:var(--color-accent-solid)]">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggle(resource.id)}
                          className="mt-1 size-4 shrink-0 accent-[color:var(--color-accent-solid)]"
                        />
                        <span className="flex min-w-0 flex-col gap-1">
                          <span className="text-sm font-semibold text-[color:var(--color-ink)]">
                            {resourceTitle(locale, resource)}
                          </span>
                          {resource.description_ar || resource.description_en ? (
                            <span className="text-xs leading-6 text-[color:var(--color-ink-soft)]">
                              {locale === "en" && resource.description_en
                                ? resource.description_en
                                : resource.description_ar}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          ) : null}

          {linkOnly.length > 0 ? (
            <section className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[color:var(--color-ink)]">
                  {t("catalog.officialOnlyResources")}
                </h3>
                <Badge variant="neutral">{t("catalog.uploadCopyNote")}</Badge>
              </div>
              {hosted.length === 0 ? (
                <p className="text-xs leading-6 text-[color:var(--color-ink-faint)]">
                  {t("catalog.noHostedResources")}
                </p>
              ) : null}
              <ul className="flex flex-col gap-2">
                {linkOnly.map((resource) => (
                  <li
                    key={resource.id}
                    className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-border)] p-3"
                  >
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-semibold text-[color:var(--color-ink)]">
                        {resourceTitle(locale, resource)}
                      </span>
                      {resource.description_ar || resource.description_en ? (
                        <span className="text-xs leading-6 text-[color:var(--color-ink-soft)]">
                          {locale === "en" && resource.description_en
                            ? resource.description_en
                            : resource.description_ar}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {resource.source_url ? (
                        <Button asChild variant="outline" size="sm">
                          <a href={resource.source_url} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="size-4" aria-hidden="true" />
                            {t("catalog.officialLink")}
                          </a>
                        </Button>
                      ) : null}
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setUploadResource(resource)}
                      >
                        <Upload className="size-4" aria-hidden="true" />
                        {t("catalog.uploadCopy")}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </Modal>

      <UploadSourceDialog
        open={uploadResource !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setUploadResource(null);
        }}
        projectId={projectId}
        catalogResourceId={uploadResource?.id}
        initialTitle={uploadResource ? resourceTitle(locale, uploadResource) : undefined}
        onUploaded={() => {
          setUploadResource(null);
          void queryClient.invalidateQueries({
            queryKey: queryKeys.projects.catalogSuggestion(projectId),
          });
          void queryClient.invalidateQueries({ queryKey: queryKeys.projects.detail(projectId) });
          toast({ title: t("catalog.ownCopyUploaded"), variant: "success" });
        }}
      />
    </>
  );
}
