"use client";

import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/PageHeader";
import { FadeIn } from "@/components/motion/FadeIn";
import { ReviewPage } from "@/features/mistakes/ReviewPage";

export default function MistakesReviewPage() {
  const t = useTranslations("mistakes.review");
  return (
    <FadeIn preset="slide-up" className="mx-auto max-w-2xl">
      <PageHeader title={t("title")} description={t("description")} />
      <ReviewPage />
    </FadeIn>
  );
}
