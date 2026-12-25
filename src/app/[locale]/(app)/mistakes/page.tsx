"use client";

import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/ui/PageHeader";
import { FadeIn } from "@/components/motion/FadeIn";
import { MistakesPanel } from "@/features/mistakes/MistakesPanel";

export default function MistakesPage() {
  const t = useTranslations("mistakes");
  return (
    <FadeIn preset="slide-up" className="mx-auto max-w-3xl">
      <PageHeader title={t("title")} description={t("description")} />
      <MistakesPanel />
    </FadeIn>
  );
}
