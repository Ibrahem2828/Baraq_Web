"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";
import type { StudyTask, TaskPriority } from "@/types/domain";
import type { UpdateStudyTaskInput } from "./api/studyPlansApi";
import { useUpdateStudyTask } from "./hooks/useStudyPlans";

const PRIORITIES: TaskPriority[] = ["low", "medium", "high"];
const MAX_MINUTES = 720;

function TaskForm({ task, onDone }: { task: StudyTask; onDone: () => void }) {
  const t = useTranslations();
  const errorMessage = useApiErrorMessage();
  const update = useUpdateStudyTask();
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description ?? "");
  const [date, setDate] = useState(task.task_date);
  const [minutes, setMinutes] = useState(String(task.estimated_minutes));
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [touched, setTouched] = useState(false);

  const minutesValue = Number(minutes);
  const titleInvalid = title.trim().length === 0;
  const minutesInvalid =
    !Number.isInteger(minutesValue) || minutesValue < 1 || minutesValue > MAX_MINUTES;
  const dateInvalid = date.length === 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (titleInvalid || minutesInvalid || dateInvalid) return;
    const patch: UpdateStudyTaskInput = {
      title: title.trim(),
      description: description.trim(),
      task_date: date,
      estimated_minutes: minutesValue,
      priority,
    };
    update.mutate({ id: task.id, patch }, { onSuccess: onDone });
  }

  const required = t("common.requiredField");

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Input
        label={t("common.titleField")}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        error={touched && titleInvalid ? required : undefined}
      />
      <Textarea
        label={t("common.descriptionField")}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          type="date"
          label={t("studyPlans.taskDate")}
          value={date}
          onChange={(event) => setDate(event.target.value)}
          error={touched && dateInvalid ? required : undefined}
        />
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={MAX_MINUTES}
          label={t("studyPlans.taskMinutes")}
          value={minutes}
          onChange={(event) => setMinutes(event.target.value)}
          error={
            touched && minutesInvalid
              ? t("studyPlans.taskMinutesInvalid", { max: MAX_MINUTES })
              : undefined
          }
        />
      </div>
      <Select
        label={t("studyPlans.taskPriority")}
        value={priority}
        onChange={(event) => setPriority(event.target.value as TaskPriority)}
        options={PRIORITIES.map((value) => ({ value, label: t(`studyPlans.priority.${value}`) }))}
      />
      {update.isError ? (
        <p role="alert" className="text-xs text-[color:var(--color-destructive)]">
          {errorMessage(update.error)}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onDone} disabled={update.isPending}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={update.isPending}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}

/** Full task editor (title, notes, day, length, priority); the form re-initialises on every open. */
export function EditTaskDialog({
  task,
  open,
  onOpenChange,
}: {
  task: StudyTask;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations();
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={t("common.edit")} className="max-w-md">
      <TaskForm task={task} onDone={() => onOpenChange(false)} />
    </Modal>
  );
}
