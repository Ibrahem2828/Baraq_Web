"use client";

import { RecommendationCards } from "@/features/results/components/ResultCards";
import { useTranslations } from "next-intl";
import { TrendingUp } from "lucide-react";
import { useRecommendations } from "@/features/results/hooks/useResults";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ListState } from "@/components/lists/ListResults";

export default function RecommendationsPage() {
  const t = useTranslations();
  const recommendations = useRecommendations();
  const items = recommendations.data?.items ?? [];

  return (
    <div>
      <PageHeader title={t("recommendations.title")} description={t("recommendations.subtitle")} />

      <ListState
        isPending={recommendations.isPending}
        isError={recommendations.isError}
        error={recommendations.error}
        onRetry={() => recommendations.refetch()}
        isEmpty={items.length === 0}
        empty={
          <EmptyState
            icon={<TrendingUp className="size-6" aria-hidden="true" />}
            title={t("emptyStates.generic.title")}
            description={t("emptyStates.generic.description")}
          />
        }
      >
        <RecommendationCards items={items} />
      </ListState>
    </div>
  );
}
