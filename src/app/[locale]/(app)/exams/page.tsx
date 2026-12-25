"use client";

import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/PageHeader";
import { FadeIn } from "@/components/motion/FadeIn";
import { ExamsPanel } from "@/features/exams/ExamsPanel";

export default function ExamsPage() {
  const t = useTranslations("exams");
  return (
    <FadeIn preset="slide-up" className="mx-auto max-w-3xl">
      <PageHeader title={t("title")} description={t("description")} />
      <ExamsPanel />
    </FadeIn>
  );
}
