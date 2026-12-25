"use client";

import { useTranslations } from "next-intl";
import { ShieldAlert } from "lucide-react";
import { useStudentProfile } from "@/features/students/hooks/useStudentProfile";
import { cn } from "@/lib/utils/cn";
import { shouldShowHealthNotice } from "./faculty";

/**
 * Short non-clinical reminder shown beside AI results to students who study a
 * health faculty. It makes no accuracy claim: it says the output is a study
 * aid, can be wrong, and must be checked against a textbook or instructor.
 * Renders nothing for school students and while the profile is loading.
 */
export function HealthNotice({ className }: { className?: string }) {
  const t = useTranslations("health.healthNotice");
  const profile = useStudentProfile();
  if (!shouldShowHealthNotice(profile.data)) return null;
  return (
    <div
      role="note"
      className={cn(
        "flex items-start gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning-bg)] p-4 text-sm",
        className,
      )}
    >
      <ShieldAlert
        className="mt-0.5 size-5 shrink-0 text-[color:var(--color-warning)]"
        aria-hidden="true"
      />
      <div className="flex flex-col gap-0.5">
        <p className="font-semibold text-[color:var(--color-ink)]">{t("title")}</p>
        <p className="text-[color:var(--color-ink-soft)]">{t("body")}</p>
      </div>
    </div>
  );
}
