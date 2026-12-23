"use client";

import { useTranslations } from "next-intl";
import { NotebookPen } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Card } from "@/components/ui/Card";
import { useIsClient } from "@/lib/utils/use-is-client";
import { REVIEW_QUEUE_LIMIT } from "./api/mistakesApi";
import { useReviewQueue } from "./hooks/useMistakes";
import { dueCountLabel } from "./schedule";

/**
 * Home card for every student: how many notebook items and flashcards are due
 * today, linking straight into the review. With nothing due it points at the
 * notebook instead. It is a convenience, so a failed load just hides it (the
 * notebook page itself shows the full error state).
 */
export function MistakesDueCard() {
  const t = useTranslations("mistakes.home");
  const mounted = useIsClient();
  const queue = useReviewQueue();
  if (!mounted || queue.isError) return null;

  const count = queue.data?.length ?? 0;
  const href = count > 0 ? "/mistakes/review" : "/mistakes";

  return (
    <Link href={href} prefetch={false} className="block h-full rounded-[var(--radius-lg)]">
      <Card interactive className="flex h-full flex-wrap items-center gap-x-5 gap-y-3 p-4 sm:p-5">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] text-[color:var(--color-accent)]">
          <NotebookPen className="size-6" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-xs font-semibold text-[color:var(--color-ink-soft)]">{t("title")}</p>
          {queue.isPending ? (
            <p className="text-base font-bold text-[color:var(--color-ink-soft)]">…</p>
          ) : count > 0 ? (
            <>
              <p className="text-base font-bold text-[color:var(--color-ink)]">
                {t("due", { count: dueCountLabel(count, REVIEW_QUEUE_LIMIT) })}
              </p>
              <p className="text-sm font-semibold text-[color:var(--color-accent)]">
                {t("startReview")}
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-bold text-[color:var(--color-ink)]">{t("none")}</p>
              <p className="text-sm text-[color:var(--color-ink-soft)]">{t("openNotebook")}</p>
            </>
          )}
        </div>
      </Card>
    </Link>
  );
}
