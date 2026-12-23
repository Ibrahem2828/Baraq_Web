"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { NotebookPen, Plus, Repeat } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/Button";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { Select } from "@/components/ui/Select";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ApiErrorText } from "@/components/feedback/ApiErrorText";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { EmptyState } from "@/components/feedback/EmptyState";
import { LoadingState } from "@/components/feedback/LoadingState";
import { useToast } from "@/components/feedback/Toast";
import { useApiError } from "@/lib/api/useApiErrorMessage";
import type { MistakeCategory, MistakeEntry, MistakeStatus } from "@/types/domain";
import { AddMistakeForm } from "./AddMistakeForm";
import { MistakeCard } from "./MistakeCard";
import { useDeleteMistake, useMistakes, useReviewQueue } from "./hooks/useMistakes";
import { dueCountLabel } from "./schedule";
import { REVIEW_QUEUE_LIMIT } from "./api/mistakesApi";

const CATEGORIES: MistakeCategory[] = ["not_understood", "forgot", "rushed", "other"];

export function MistakesPanel() {
  const t = useTranslations("mistakes");
  const { toast } = useToast();
  const resolveError = useApiError();
  const [status, setStatus] = useState<MistakeStatus>("active");
  const [category, setCategory] = useState<"" | MistakeCategory>("");
  const [adding, setAdding] = useState(false);
  const [pending, setPending] = useState<MistakeEntry | null>(null);

  const mistakes = useMistakes({ status, ...(category ? { category } : {}) });
  const queue = useReviewQueue();
  const remove = useDeleteMistake();

  const dueCount = queue.data?.length ?? 0;
  const items = mistakes.data?.pages.flatMap((page) => page.items) ?? [];

  const actions = (
    <>
      {dueCount > 0 ? (
        <Button asChild variant="secondary">
          <Link href="/mistakes/review">
            <Repeat className="size-4" aria-hidden="true" />
            {t("reviewTodayCount", { count: dueCountLabel(dueCount, REVIEW_QUEUE_LIMIT) })}
          </Link>
        </Button>
      ) : null}
      <Button onClick={() => setAdding(true)} disabled={adding}>
        <Plus className="size-4" aria-hidden="true" />
        {t("add")}
      </Button>
    </>
  );

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-end gap-4">
          <SegmentedControl
            label={t("filter.status")}
            value={status}
            onChange={setStatus}
            options={[
              { value: "active", label: t("filter.active") },
              { value: "mastered", label: t("filter.mastered") },
            ]}
          />
          <Select
            label={t("filter.category")}
            value={category}
            onChange={(event) => setCategory(event.target.value as "" | MistakeCategory)}
            options={[
              { value: "", label: t("filter.allCategories") },
              ...CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) })),
            ]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">{actions}</div>
      </div>

      {adding ? <AddMistakeForm onDone={() => setAdding(false)} /> : null}

      {mistakes.isPending ? (
        <LoadingState />
      ) : mistakes.isError && !mistakes.data ? (
        <ApiErrorState
          error={mistakes.error}
          title={t("loadError")}
          onRetry={() => mistakes.refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<NotebookPen className="size-6" aria-hidden="true" />}
          title={status === "mastered" || category ? t("emptyFilteredTitle") : t("emptyTitle")}
          description={
            status === "mastered" || category ? t("emptyFilteredBody") : t("emptyBody")
          }
        />
      ) : (
        <>
          <ul className="flex flex-col gap-3">
            {items.map((entry) => (
              <MistakeCard key={entry.id} entry={entry} onDelete={setPending} />
            ))}
          </ul>
          {mistakes.hasNextPage ? (
            <div className="mt-6 flex justify-center">
              <Button
                variant="outline"
                loading={mistakes.isFetchingNextPage}
                onClick={() => mistakes.fetchNextPage()}
              >
                {t("loadMore")}
              </Button>
            </div>
          ) : null}
          {mistakes.isError ? (
            <ApiErrorText error={mistakes.error} className="mt-3 text-center text-sm text-[color:var(--color-destructive)]" />
          ) : null}
        </>
      )}

      <ConfirmationDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setPending(null);
        }}
        title={t("delete.title")}
        description={t("delete.body")}
        confirmLabel={t("delete.confirm")}
        cancelLabel={t("form.cancel")}
        destructive
        loading={remove.isPending}
        onConfirm={() => {
          if (!pending || remove.isPending) return;
          remove.mutate(pending.id, {
            onSuccess: () => {
              toast({ title: t("delete.done"), variant: "success" });
              setPending(null);
            },
            onError: (error) => {
              toast({ title: resolveError(error).message, variant: "error" });
              setPending(null);
            },
          });
        }}
      />
    </div>
  );
}
