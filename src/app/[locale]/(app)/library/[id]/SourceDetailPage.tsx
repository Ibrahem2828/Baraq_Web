"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Pencil, Trash2 } from "lucide-react";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { EditDetailsDialog } from "@/components/ui/EditDetailsDialog";
import { Link, useRouter } from "@/i18n/navigation";
import {
  useSource,
  useProcessSource,
  useSourceCapabilities,
  useUpdateSource,
  useDeleteSource,
} from "@/features/sources/hooks/useSources";
import { CHARACTER_LIST } from "@/config/characters";
import type { SourceStatus } from "@/types/domain";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";

const STATUS_VARIANT: Record<SourceStatus, "neutral" | "info" | "success" | "destructive"> = {
  uploaded: "neutral",
  processing: "info",
  ready: "success",
  failed: "destructive",
};

export function SourceDetailPage({ id }: { id: string }) {
  const t = useTranslations();
  const router = useRouter();
  const source = useSource(id);
  const capabilities = useSourceCapabilities(id);
  const processSource = useProcessSource();
  const updateSource = useUpdateSource(id);
  const deleteSource = useDeleteSource();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (source.isPending) return <LoadingState label={t("common.loading")} />;
  if (source.isError || !source.data) {
    return (
      <ApiErrorState error={source.error} onRetry={() => source.refetch()} />
    );
  }

  const data = source.data;
  // `status === "ready"` is NOT the readiness signal. `uploaded` is the
  // terminal success state for every non-text source — Django's
  // process_source() leaves PDFs/DOCX/PPTX there on purpose, because
  // extraction belongs to the AI service — so gating on `ready` blocked those
  // formats forever behind a "process" button that only ever re-wrote
  // `uploaded`. The authoritative signal is the capabilities contract, which
  // the backend now evaluates from source state, type and subscription
  // together (apps/sources/capabilities.py).
  const hasFailed = data.status === "failed";
  // Only a failed source has anything to gain from re-running processing; for
  // `uploaded`/`ready` it is a no-op that just re-stamps sha256/processed_at.
  const canRetryProcessing = hasFailed;

  return (
    <div>
      <PageHeader
        title={data.title}
        description={data.source_type}
        actions={
          <>
            <Badge variant={STATUS_VARIANT[data.status]}>
              {t(`library.status.${data.status}`)}
            </Badge>
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="size-4" aria-hidden="true" />
              {t("common.edit")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-[color:var(--color-destructive)]"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {t("common.delete")}
            </Button>
          </>
        }
      />

      {data.catalog_resource ? (
        <Card className="mb-6 flex flex-col gap-2 border-[color:var(--color-accent-solid)]/30">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">{t("catalog.sourceLinkedBadge")}</Badge>
            <Link
              href="/curriculum"
              className="text-sm font-semibold text-[color:var(--color-accent)] underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none rounded-[var(--radius-sm)]"
            >
              {t("catalog.sourceLinkedLink")}
            </Link>
          </div>
          <p className="text-sm leading-6 text-[color:var(--color-ink-soft)]">
            {t("catalog.sourceLinkedNote")}
          </p>
        </Card>
      ) : null}

      <Card className="mb-6 flex flex-col items-start gap-3">
        <h2 className="text-sm font-bold text-[color:var(--color-ink)]">
          {t("library.detail.extractedText")}
        </h2>
        <p className="text-sm whitespace-pre-line text-[color:var(--color-ink-soft)]">
          {data.extracted_text_preview ||
            t(
              data.source_type === "text"
                ? "library.detail.noExtractedText"
                : "library.detail.extractedByAi",
            )}
        </p>
        {canRetryProcessing ? (
          <Button
            variant="outline"
            onClick={() => processSource.mutate(data.id)}
            loading={processSource.isPending}
          >
            {t("library.detail.retryProcessing")}
          </Button>
        ) : null}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="text-sm font-bold text-[color:var(--color-ink)]">
          {t("library.detail.useWithCharacter")}
        </h2>
        {hasFailed ? (
          <EmptyState
            title={t("library.detail.processingFailedTitle")}
            description={t("library.detail.processingFailedDescription")}
          />
        ) : capabilities.isPending ? (
          <LoadingState label={t("common.loading")} />
        ) : capabilities.isError || !capabilities.data ? (
          <ApiErrorState error={capabilities.error} onRetry={() => capabilities.refetch()} />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-3">
              {CHARACTER_LIST.map((character) => {
                const capability = capabilities.data[character.key];
                // A character's availability comes from the backend's
                // capability/entitlement contract. The Arabic message explains
                // a real source or plan restriction without exposing a
                // browser-only toggle as a fake product limitation.
                if (!character.isLive) {
                  return (
                    <div
                      key={character.key}
                      className="flex flex-col gap-1 rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] px-4 py-3 text-sm"
                    >
                      <span className="font-semibold text-[color:var(--color-ink-faint)]">
                        {t(`characters.${character.key}.name`)}
                      </span>
                      <span className="text-xs text-[color:var(--color-ink-faint)]">
                        {t("common.comingSoon")}
                      </span>
                    </div>
                  );
                }
                if (!capability?.available) {
                  return (
                    <div
                      key={character.key}
                      className="flex flex-col gap-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] px-4 py-3 text-sm"
                    >
                      <span className="font-semibold text-[color:var(--color-ink-faint)]">
                        {t(`characters.${character.key}.name`)}
                      </span>
                      {capability?.message ? (
                        <span className="text-xs text-[color:var(--color-ink-faint)]">
                          {capability.message}
                        </span>
                      ) : null}
                    </div>
                  );
                }
                // One start flow: the character's page, with this source
                // already selected and the learner's request box.
                const query = new URLSearchParams({ source: String(data.id) });
                if (data.project) query.set("project", data.project);
                return (
                  <Button
                    key={character.key}
                    variant="secondary"
                    title={capability.message}
                    onClick={() => router.push(`/characters/${character.key}?${query.toString()}`)}
                  >
                    {t(`characters.${character.key}.name`)}
                  </Button>
                );
              })}
            </div>
          </div>
        )}
      </Card>

      <EditDetailsDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        heading={t("common.edit")}
        initialTitle={data.title}
        initialDescription={data.description}
        loading={updateSource.isPending}
        onSubmit={(values) =>
          updateSource.mutate(
            { title: values.title, description: values.description || null },
            { onSuccess: () => setEditOpen(false) },
          )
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
        loading={deleteSource.isPending}
        onConfirm={() =>
          deleteSource.mutate(id, {
            onSuccess: () => router.replace("/library"),
            onSettled: () => setDeleteOpen(false),
          })
        }
      />
    </div>
  );
}
