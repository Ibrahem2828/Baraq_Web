"use client";

import { Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { Chip } from "@/components/ui/Chip";

/** "I only have 15 minutes": narrows today's list to short tasks that are still open. */
export function QuickFilter({
  active,
  count,
  onToggle,
}: {
  active: boolean;
  count: number;
  onToggle: () => void;
}) {
  const t = useTranslations("study.quick");
  return (
    <div className="mb-4 flex items-center gap-3">
      <Chip selected={active} onClick={onToggle} className="press min-h-10 px-4 font-semibold">
        <Zap className="size-4" aria-hidden="true" />
        {t("label")}
      </Chip>
      <span aria-live="polite" className="text-xs text-[color:var(--color-ink-soft)]">
        {active ? t("count", { count }) : null}
      </span>
    </div>
  );
}
