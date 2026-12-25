"use client";

import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/PageHeader";
import { CurriculumMap } from "@/features/catalog/components/CurriculumMap";

export default function CurriculumPage() {
  const t = useTranslations();
  return (
    <div>
      <PageHeader title={t("curriculum.title")} description={t("curriculum.subtitle")} />
      <CurriculumMap />
    </div>
  );
}
