"use client";

import { TranscriptionCards } from "@/features/results/components/ResultCards";
import { useTranslations } from "next-intl";
import { Mic } from "lucide-react";
import { useTranscriptions } from "@/features/results/hooks/useResults";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ListState } from "@/components/lists/ListResults";

export default function TranscriptionsPage() {
  const t = useTranslations();
  const transcriptions = useTranscriptions();
  const items = transcriptions.data?.items ?? [];

  return (
    <div>
      <PageHeader title={t("transcriptions.title")} description={t("transcriptions.subtitle")} />

      <ListState
        isPending={transcriptions.isPending}
        isError={transcriptions.isError}
        error={transcriptions.error}
        onRetry={() => transcriptions.refetch()}
        isEmpty={items.length === 0}
        empty={
          <EmptyState
            icon={<Mic className="size-6" aria-hidden="true" />}
            title={t("emptyStates.generic.title")}
            description={t("emptyStates.generic.description")}
          />
        }
      >
        <TranscriptionCards items={items} />
      </ListState>
    </div>
  );
}
