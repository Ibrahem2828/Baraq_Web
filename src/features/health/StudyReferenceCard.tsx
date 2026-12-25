"use client";

import { useTranslations } from "next-intl";
import { BookOpenText } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/Card";
import { useStudentProfile } from "@/features/students/hooks/useStudentProfile";
import { hasFaculty } from "./faculty";

/** Home shortcut to the study reference; shown only to students with a health faculty. */
export function StudyReferenceCard() {
  const t = useTranslations("reference.card");
  const profile = useStudentProfile();
  if (!hasFaculty(profile.data?.faculty)) return null;
  return (
    <Link href="/reference" prefetch={false} className="block h-full rounded-[var(--radius-lg)]">
      <Card interactive className="flex h-full items-center gap-4 p-4 sm:p-5">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] text-[color:var(--color-accent)]">
          <BookOpenText className="size-6" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-base font-bold text-[color:var(--color-ink)]">{t("title")}</p>
          <p className="text-sm text-[color:var(--color-ink-soft)]">{t("body")}</p>
        </div>
      </Card>
    </Link>
  );
}
