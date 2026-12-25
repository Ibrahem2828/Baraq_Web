"use client";

import { useTranslations } from "next-intl";
import { useSummary } from "@/features/results/hooks/useResults";
import {
  OpenSourceLink,
  OpenProjectLink,
} from "@/features/results/components/RelatedArtifactLinks";
import { PageHeader } from "@/components/ui/PageHeader";
import { HealthNotice } from "@/features/health/HealthNotice";
import { FlashcardDeck } from "@/features/study/FlashcardDeck";
import { AIJobFeedback } from "@/features/ai-jobs/components/AIJobFeedback";
import { useResultJobId } from "@/features/ai-jobs/hooks/useResultJobId";
import { Card } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { StructuredText } from "@/components/content/StructuredText";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";

export function SummaryDetailPage({ id }: { id: string }) {
  const t = useTranslations();
  const summary = useSummary(id);
  // The finished job that produced this summary, when one can be verified; the rating card is its own.
  const ratingJobId = useResultJobId({
    character: "kholasa",
    resultType: "summary",
    resultId: summary.data?.id,
  });

  if (summary.isPending) return <LoadingState label={t("common.loading")} />;
  if (summary.isError || !summary.data) {
    return (
      <ApiErrorState error={summary.error} onRetry={() => summary.refetch()} />
    );
  }

  const data = summary.data;

  return (
    <div>
      <PageHeader
        title={data.title}
        description={data.short_summary}
        actions={
          <>
            <OpenSourceLink sourceId={data.source} />
            <OpenProjectLink projectId={data.project} />
          </>
        }
      />

      <div className="flex flex-col gap-6">
        <HealthNotice />
        {data.covered_topics.length > 0 ? (
          <div
            className="flex flex-wrap items-center gap-2"
            aria-label={t("summaries.coveredTopics")}
          >
            {data.covered_topics.map((topic, index) => (
              <Chip key={index} tabIndex={-1} className="pointer-events-none">
                {topic}
              </Chip>
            ))}
          </div>
        ) : null}

        <Card>
          <h2 className="mb-3 text-base font-bold text-[color:var(--color-ink)]">
            {t("summaries.detailed")}
          </h2>
          <StructuredText text={data.detailed_summary} />
        </Card>

        {data.key_points.length > 0 ? (
          <Card>
            <h3 className="mb-3 text-base font-bold text-[color:var(--color-ink)]">
              {t("summaries.keyPoints")}
            </h3>
            <ul className="flex flex-col gap-2">
              {data.key_points.map((point, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2 text-sm text-[color:var(--color-ink-soft)]"
                >
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[color:var(--color-accent-solid)]" />
                  {point}
                </li>
              ))}
            </ul>
          </Card>
        ) : null}

        {data.important_terms.length > 0 ? (
          <Card>
            <h3 className="mb-3 text-base font-bold text-[color:var(--color-ink)]">
              {t("summaries.importantTerms")}
            </h3>
            <div className="flex flex-wrap gap-2">
              {data.important_terms.map((term, index) => (
                <Chip key={index} tabIndex={-1} className="pointer-events-none">
                  {term}
                </Chip>
              ))}
            </div>
          </Card>
        ) : null}

        {data.flashcards && data.flashcards.length > 0 ? (
          <FlashcardDeck cards={data.flashcards} summaryId={data.id} />
        ) : null}

        {data.review_questions.length > 0 ? (
          <Card>
            <h3 className="mb-3 text-base font-bold text-[color:var(--color-ink)]">
              {t("summaries.reviewQuestions")}
            </h3>
            <ol className="flex flex-col gap-2 ps-4 text-sm text-[color:var(--color-ink-soft)]">
              {data.review_questions.map((question, index) => (
                <li key={index} className="list-decimal ps-1">
                  {question}
                </li>
              ))}
            </ol>
          </Card>
        ) : null}

        {/* Rating sits where the student finishes reading the summary. */}
        {ratingJobId ? <AIJobFeedback key={ratingJobId} kind="summary" publicId={ratingJobId} /> : null}
      </div>
    </div>
  );
}
