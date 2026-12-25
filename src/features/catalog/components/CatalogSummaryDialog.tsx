"use client";

import { useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import { useCatalogSummary } from "../hooks/useCatalog";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Chip } from "@/components/ui/Chip";
import { StructuredText } from "@/components/content/StructuredText";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";

/**
 * Reads an approved student-generated summary of a catalogue resource. It is
 * free ready material: no AI job is created and no tokens are spent.
 */
export function CatalogSummaryDialog({
  summaryId,
  onOpenChange,
}: {
  summaryId: number | null;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations();
  const summary = useCatalogSummary(summaryId, summaryId !== null);
  const open = summaryId !== null;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={summary.data?.title ?? t("catalog.freeSummary")}
      description={summary.data ? t("catalog.summaryFrom", { resource: summary.data.resource_title }) : undefined}
      className="w-[min(94vw,42rem)]"
      footer={
        <Button variant="ghost" onClick={() => onOpenChange(false)}>
          {t("common.close")}
        </Button>
      }
    >
      {summary.isPending ? (
        <LoadingState label={t("common.loading")} />
      ) : summary.isError || !summary.data ? (
        <ApiErrorState error={summary.error} onRetry={() => summary.refetch()} />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">{t("catalog.freeFromPeers")}</Badge>
            {summary.data.resource_source_url ? (
              <a
                href={summary.data.resource_source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[color:var(--color-accent)] underline-offset-4 hover:underline"
              >
                <ExternalLink className="size-3.5" aria-hidden="true" />
                {t("catalog.officialLink")}
              </a>
            ) : null}
          </div>

          {summary.data.covered_topics.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2" aria-label={t("summaries.coveredTopics")}>
              {summary.data.covered_topics.map((topic, index) => (
                <Chip key={index} tabIndex={-1} className="pointer-events-none">
                  {topic}
                </Chip>
              ))}
            </div>
          ) : null}

          {summary.data.short_summary ? (
            <p className="text-sm leading-7 text-[color:var(--color-ink-soft)]">
              {summary.data.short_summary}
            </p>
          ) : null}

          {summary.data.detailed_summary ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-[color:var(--color-ink)]">
                {t("summaries.detailed")}
              </h3>
              <StructuredText text={summary.data.detailed_summary} />
            </section>
          ) : null}

          {summary.data.key_points.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-[color:var(--color-ink)]">
                {t("summaries.keyPoints")}
              </h3>
              <ul className="flex flex-col gap-1.5">
                {summary.data.key_points.map((point, index) => (
                  <li
                    key={index}
                    className="flex items-start gap-2 text-sm text-[color:var(--color-ink-soft)]"
                  >
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[color:var(--color-accent-solid)]" />
                    {point}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {summary.data.important_terms.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-[color:var(--color-ink)]">
                {t("summaries.importantTerms")}
              </h3>
              <div className="flex flex-wrap gap-2">
                {summary.data.important_terms.map((term, index) => (
                  <Chip key={index} tabIndex={-1} className="pointer-events-none">
                    {term}
                  </Chip>
                ))}
              </div>
            </section>
          ) : null}

          {summary.data.flashcards.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-[color:var(--color-ink)]">
                {t("summaries.flashcards")}
              </h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {summary.data.flashcards.map((card, index) => (
                  <li
                    key={index}
                    className="rounded-[var(--radius-md)] border border-[color:var(--color-border)] p-3 text-sm"
                  >
                    <p className="font-semibold text-[color:var(--color-ink)]">{card.front}</p>
                    <p className="mt-1 text-[color:var(--color-ink-soft)]">{card.back}</p>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {summary.data.review_questions.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-[color:var(--color-ink)]">
                {t("summaries.reviewQuestions")}
              </h3>
              <ol className="flex list-decimal flex-col gap-1.5 ps-5 text-sm text-[color:var(--color-ink-soft)]">
                {summary.data.review_questions.map((question, index) => (
                  <li key={index}>{question}</li>
                ))}
              </ol>
            </section>
          ) : null}

          {summary.data.limitations.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-bold text-[color:var(--color-ink)]">
                {t("catalog.limitations")}
              </h3>
              <ul className="flex list-disc flex-col gap-1.5 ps-5 text-sm text-[color:var(--color-ink-soft)]">
                {summary.data.limitations.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}
    </Modal>
  );
}
