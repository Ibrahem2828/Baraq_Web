"use client";

import { useRef, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { ApiErrorText, useRateLimitWait } from "@/components/feedback/ApiErrorText";
import { useToast } from "@/components/feedback/Toast";
import { useUserSubjects } from "@/features/subjects/hooks/useSubjects";
import type { MistakeCategory } from "@/types/domain";
import { useCreateMistake } from "./hooks/useMistakes";

const CATEGORIES: MistakeCategory[] = ["not_understood", "forgot", "rushed", "other"];

/** Add a mistake by hand (a paper exam, a class quiz). One question is enough. */
export function AddMistakeForm({ onDone }: { onDone: () => void }) {
  const t = useTranslations("mistakes");
  const { toast } = useToast();
  const create = useCreateMistake();
  const subjects = useUserSubjects();
  const [question, setQuestion] = useState("");
  const [correct, setCorrect] = useState("");
  const [mine, setMine] = useState("");
  const [explanation, setExplanation] = useState("");
  const [topic, setTopic] = useState("");
  const [category, setCategory] = useState<MistakeCategory>("forgot");
  const [subject, setSubject] = useState("");
  const [touched, setTouched] = useState(false);
  // A ref, not state: two quick clicks both run before React re-renders the disabled button.
  const submitting = useRef(false);
  const wait = useRateLimitWait(create.error);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (submitting.current || create.isPending || wait > 0) return;
    setTouched(true);
    if (!question.trim()) return;
    submitting.current = true;
    create.mutate(
      {
        question_text: question.trim(),
        category,
        ...(correct.trim() ? { correct_answer_text: correct.trim() } : {}),
        ...(mine.trim() ? { student_answer_text: mine.trim() } : {}),
        ...(explanation.trim() ? { explanation: explanation.trim() } : {}),
        ...(topic.trim() ? { topic: topic.trim() } : {}),
        ...(subject ? { subject: Number(subject) } : {}),
      },
      {
        onSuccess: () => {
          toast({ title: t("form.added"), variant: "success" });
          onDone();
        },
        onSettled: () => {
          submitting.current = false;
        },
      },
    );
  };

  return (
    <Card className="mb-6">
      <h2 className="mb-4 text-lg font-bold text-[color:var(--color-ink)]">{t("form.title")}</h2>
      <form onSubmit={submit} noValidate className="flex flex-col gap-4">
        <Textarea
          label={t("form.question")}
          placeholder={t("form.questionPlaceholder")}
          maxLength={5000}
          rows={3}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          error={touched && !question.trim() ? t("form.questionRequired") : undefined}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Textarea
            label={t("form.correctAnswer")}
            maxLength={5000}
            rows={2}
            value={correct}
            onChange={(event) => setCorrect(event.target.value)}
          />
          <Textarea
            label={t("form.yourAnswer")}
            maxLength={5000}
            rows={2}
            value={mine}
            onChange={(event) => setMine(event.target.value)}
          />
        </div>
        <Textarea
          label={t("form.explanation")}
          maxLength={10000}
          rows={2}
          value={explanation}
          onChange={(event) => setExplanation(event.target.value)}
        />
        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label={t("form.topic")}
            maxLength={255}
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
          />
          <Select
            label={t("form.category")}
            value={category}
            onChange={(event) => setCategory(event.target.value as MistakeCategory)}
            options={CATEGORIES.map((value) => ({ value, label: t(`categories.${value}`) }))}
          />
          <Select
            label={t("form.subject")}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            disabled={subjects.isPending}
            options={[
              { value: "", label: t("form.subjectNone") },
              ...(subjects.data?.items ?? []).map((item) => ({
                value: String(item.subject.id),
                label: item.subject.name,
              })),
            ]}
          />
        </div>
        {create.isError ? <ApiErrorText error={create.error} /> : null}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" loading={create.isPending} disabled={wait > 0}>
            {t("form.save")}
          </Button>
          <Button type="button" variant="ghost" onClick={onDone}>
            {t("form.cancel")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
