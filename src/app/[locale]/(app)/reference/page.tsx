"use client";

import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/PageHeader";
import { FadeIn } from "@/components/motion/FadeIn";
import { ReferencePanel } from "@/features/health/ReferencePanel";

export default function ReferencePage() {
  const t = useTranslations("reference");
  return (
    <FadeIn preset="slide-up" className="mx-auto max-w-3xl">
      <PageHeader title={t("title")} description={t("description")} />
      <ReferencePanel />
    </FadeIn>
  );
}
