"use client";

import { SummaryCards } from "@/features/results/components/ResultCards";
import { useTranslations } from "next-intl";
import { FileText } from "lucide-react";
import { useSummaries } from "@/features/results/hooks/useResults";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ListState } from "@/components/lists/ListResults";

export default function SummariesPage() {
  const t = useTranslations();
  const summaries = useSummaries();
  const items = summaries.data?.items ?? [];

  return (
    <div>
      <PageHeader title={t("summaries.title")} description={t("summaries.subtitle")} />

      <ListState
        isPending={summaries.isPending}
        isError={summaries.isError}
        error={summaries.error}
        onRetry={() => summaries.refetch()}
        isEmpty={items.length === 0}
        empty={
          <EmptyState
            icon={<FileText className="size-6" aria-hidden="true" />}
            title={t("emptyStates.generic.title")}
            description={t("emptyStates.generic.description")}
          />
        }
      >
        <SummaryCards items={items} />
      </ListState>
    </div>
  );
}
