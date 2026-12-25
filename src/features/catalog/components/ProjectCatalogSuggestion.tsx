"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { GraduationCap } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { queryKeys } from "@/lib/query/keys";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";
import { useToast } from "@/components/feedback/Toast";
import { useDismissCatalogSuggestion, useProjectCatalogSuggestion } from "../hooks/useCatalog";
import { subjectName } from "../names";
import { CatalogAttachDialog } from "./CatalogAttachDialog";
import { UploadSourceDialog } from "@/features/sources/components/UploadSourceDialog";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

/**
 * On a project whose title matches a Damascus University subject, offers to
 * add that subject's curated sources. Declining remembers the refusal and
 * opens the normal upload dialog so the student can use their own material.
 */
export function ProjectCatalogSuggestion({ projectId }: { projectId: string }) {
  const t = useTranslations();
  const locale = useLocale();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const errorMessage = useApiErrorMessage();
  const suggestionQuery = useProjectCatalogSuggestion(projectId);
  const dismiss = useDismissCatalogSuggestion(projectId);

  const [attachOpen, setAttachOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  if (suggestionQuery.isPending || suggestionQuery.isError || !suggestionQuery.data) {
    return null;
  }

  const { suggestion, accepted_subject: acceptedSubject } = suggestionQuery.data;

  if (acceptedSubject) {
    return (
      <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <p className="inline-flex items-center gap-2 text-sm text-[color:var(--color-ink-soft)]">
          <GraduationCap
            className="size-4 text-[color:var(--color-accent)]"
            aria-hidden="true"
          />
          {t("catalog.acceptedBanner", { subject: subjectName(locale, acceptedSubject) })}
        </p>
        <Link
          href={`/curriculum/${acceptedSubject.id}`}
          className="text-sm font-semibold text-[color:var(--color-accent)] underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none rounded-[var(--radius-sm)]"
        >
          {t("catalog.openSubject")}
        </Link>
      </Card>
    );
  }

  if (!suggestion) return null;
  const name = subjectName(locale, suggestion.subject);

  return (
    <>
      <Card className="mb-5 border-[color:var(--color-accent-solid)]/35 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-accent-solid)]/15 text-[color:var(--color-accent)]">
              <GraduationCap className="size-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-bold text-[color:var(--color-ink)]">
                {t("catalog.suggestionTitle", { subject: name })}
              </h2>
              <p className="text-sm leading-6 text-[color:var(--color-ink-soft)]">
                {t("catalog.suggestionDescription")}
              </p>
              <p className="text-xs text-[color:var(--color-ink-faint)]">
                {t("catalog.suggestionSource")}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
            <Button size="sm" onClick={() => setAttachOpen(true)}>
              {t("catalog.suggestionAccept")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={dismiss.isPending}
              onClick={() =>
                dismiss.mutate(suggestion.subject.id, {
                  onSuccess: () => setUploadOpen(true),
                  onError: (error) => toast({ title: errorMessage(error), variant: "error" }),
                })
              }
            >
              {t("catalog.suggestionDecline")}
            </Button>
          </div>
        </div>
      </Card>

      <CatalogAttachDialog
        open={attachOpen}
        onOpenChange={setAttachOpen}
        projectId={projectId}
        suggestion={suggestion}
      />

      <UploadSourceDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        projectId={projectId}
        onUploaded={() => {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.projects.catalogSuggestion(projectId),
          });
        }}
      />
    </>
  );
}
