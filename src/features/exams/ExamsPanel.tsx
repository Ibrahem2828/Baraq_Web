"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { IconButton } from "@/components/ui/IconButton";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { EmptyState } from "@/components/feedback/EmptyState";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { useToast } from "@/components/feedback/Toast";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";
import { useUserSubjects } from "@/features/subjects/hooks/useSubjects";
import type { Exam } from "@/types/domain";
import { useCreateExam, useDeleteExam, useExams } from "./hooks/useExams";
import { daysUntil, examPhase } from "./countdown";
import { ExamPhaseBadge, useDaysLabel } from "./ExamBadge";

export function formatExamDate(value: string, locale: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(
    new Date(year, month - 1, day),
  );
}

function AddExamForm({ onDone }: { onDone: () => void }) {
  const t = useTranslations("exams");
  const { toast } = useToast();
  const errorMessage = useApiErrorMessage();
  const create = useCreateExam();
  const subjects = useUserSubjects();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [subject, setSubject] = useState("");
  const [touched, setTouched] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!title.trim() || !date) return;
    create.mutate(
      {
        title: title.trim(),
        exam_date: date,
        ...(subject ? { subject: Number(subject) } : {}),
      },
      {
        onSuccess: () => {
          toast({ title: t("added"), variant: "success" });
          onDone();
        },
      },
    );
  };

  return (
    <Card className="mb-6">
      <h2 className="mb-4 text-lg font-bold text-[color:var(--color-ink)]">{t("formTitle")}</h2>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Input
          label={t("examTitle")}
          placeholder={t("examTitlePlaceholder")}
          maxLength={200}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={touched && !title.trim() ? t("titleRequired") : undefined}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label={t("date")}
            type="date"
            dir="ltr"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            error={touched && !date ? t("dateRequired") : undefined}
          />
          <Select
            label={t("subject")}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            disabled={subjects.isPending}
            options={[
              { value: "", label: t("subjectNone") },
              ...(subjects.data?.items ?? []).map((item) => ({
                value: String(item.subject.id),
                label: item.subject.name,
              })),
            ]}
          />
        </div>
        {create.isError ? (
          <p role="alert" className="text-sm text-[color:var(--color-destructive)]">
            {errorMessage(create.error)}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={create.isPending}>
            {t("save")}
          </Button>
          <Button type="button" variant="ghost" onClick={onDone}>
            {t("cancel")}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function ExamRow({ exam, onDelete }: { exam: Exam; onDelete: (exam: Exam) => void }) {
  const t = useTranslations("exams");
  const locale = useLocale();
  const daysLabel = useDaysLabel();
  const days = daysUntil(exam.exam_date);
  const phase = examPhase(days);
  const finished = phase === "finished";
  return (
    <li>
      <Card className="flex flex-wrap items-center gap-x-5 gap-y-3 p-4 sm:p-5">
        <div
          className="flex size-16 shrink-0 flex-col items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-bg-soft)] text-[color:var(--color-ink)]"
          aria-hidden="true"
        >
          <span className="text-2xl leading-none font-bold tabular-nums">
            {finished ? "–" : days}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="truncate text-base font-bold text-[color:var(--color-ink)]">
            {exam.title}
          </h3>
          <p className="text-sm text-[color:var(--color-ink-soft)]">
            {formatExamDate(exam.exam_date, locale)}
            {exam.subject_name ? ` · ${exam.subject_name}` : ""}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <ExamPhaseBadge phase={phase} />
            <span className="text-sm font-semibold text-[color:var(--color-ink)]">
              {daysLabel(days)}
            </span>
          </div>
        </div>
        <IconButton
          aria-label={t("delete")}
          title={t("delete")}
          variant="ghost"
          onClick={() => onDelete(exam)}
        >
          <Trash2 className="size-5" aria-hidden="true" />
        </IconButton>
      </Card>
    </li>
  );
}

export function ExamsPanel() {
  const t = useTranslations("exams");
  const { toast } = useToast();
  const exams = useExams();
  const remove = useDeleteExam();
  const [adding, setAdding] = useState(false);
  const [pending, setPending] = useState<Exam | null>(null);

  const addButton = (
    <Button onClick={() => setAdding(true)} disabled={adding}>
      <Plus className="size-4" aria-hidden="true" />
      {t("add")}
    </Button>
  );

  if (exams.isPending) return <LoadingState />;
  if (exams.isError) {
    return (
      <ApiErrorState title={t("loadError")} error={exams.error} onRetry={() => exams.refetch()} />
    );
  }

  const withDays = exams.data.items
    .map((exam) => ({ exam, days: daysUntil(exam.exam_date) }))
    .filter((entry) => Number.isFinite(entry.days));
  const upcoming = withDays.filter((entry) => entry.days >= 0).sort((a, b) => a.days - b.days);
  const past = withDays.filter((entry) => entry.days < 0).sort((a, b) => b.days - a.days);

  return (
    <div>
      <div className="mb-6 flex justify-end">{addButton}</div>
      {adding ? <AddExamForm onDone={() => setAdding(false)} /> : null}

      {withDays.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="size-6" aria-hidden="true" />}
          title={t("emptyTitle")}
          description={t("emptyBody")}
        />
      ) : (
        <div className="flex flex-col gap-8">
          {upcoming.length > 0 ? (
            <section aria-labelledby="exams-upcoming">
              <h2
                id="exams-upcoming"
                className="mb-3 text-lg font-bold text-[color:var(--color-ink)]"
              >
                {t("upcoming")}
              </h2>
              <ul className="flex flex-col gap-3">
                {upcoming.map(({ exam }) => (
                  <ExamRow key={exam.id} exam={exam} onDelete={setPending} />
                ))}
              </ul>
            </section>
          ) : null}
          {past.length > 0 ? (
            <section aria-labelledby="exams-past">
              <h2 id="exams-past" className="mb-3 text-lg font-bold text-[color:var(--color-ink)]">
                {t("past")}
              </h2>
              <ul className="flex flex-col gap-3 opacity-80">
                {past.map(({ exam }) => (
                  <ExamRow key={exam.id} exam={exam} onDelete={setPending} />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      )}

      <ConfirmationDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        title={t("deleteTitle")}
        description={pending ? `${pending.title} — ${t("deleteBody")}` : t("deleteBody")}
        confirmLabel={t("deleteConfirm")}
        cancelLabel={t("cancel")}
        destructive
        loading={remove.isPending}
        onConfirm={() => {
          if (!pending) return;
          remove.mutate(pending.id, {
            onSuccess: () => {
              toast({ title: t("deleted"), variant: "success" });
              setPending(null);
            },
            onError: () => {
              toast({ title: t("deleteFailed"), variant: "error" });
              setPending(null);
            },
          });
        }}
      />
    </div>
  );
}
