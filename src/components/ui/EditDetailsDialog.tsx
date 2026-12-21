"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Modal } from "./Modal";
import { Button } from "./Button";
import { Input } from "./Input";
import { Textarea } from "./Textarea";

export interface EditDetailsValues {
  title: string;
  description: string;
}

export interface EditDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  heading: string;
  initialTitle: string;
  initialDescription?: string | null;
  loading?: boolean;
  /** Called with trimmed values once the title is non-empty. */
  onSubmit: (values: EditDetailsValues) => void;
}

function EditDetailsForm({
  initialTitle,
  initialDescription,
  loading,
  onSubmit,
  onCancel,
}: Pick<EditDetailsDialogProps, "initialTitle" | "initialDescription" | "loading" | "onSubmit"> & {
  onCancel: () => void;
}) {
  const t = useTranslations();
  const [title, setTitle] = useState(initialTitle);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [touched, setTouched] = useState(false);
  const missingTitle = title.trim().length === 0;

  function submit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (missingTitle) return;
    onSubmit({ title: title.trim(), description: description.trim() });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <Input
        label={t("common.titleField")}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        error={touched && missingTitle ? t("common.requiredField") : undefined}
      />
      <Textarea
        label={t("common.descriptionField")}
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={loading}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" loading={loading}>
          {t("common.save")}
        </Button>
      </div>
    </form>
  );
}

/**
 * Shared "edit title + description" dialog for quizzes, study plans and
 * study tasks. The form lives inside the modal content, so its state is
 * re-initialised from the current values every time the dialog opens.
 */
export function EditDetailsDialog({
  open,
  onOpenChange,
  heading,
  ...rest
}: EditDetailsDialogProps) {
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={heading} className="max-w-md">
      <EditDetailsForm onCancel={() => onOpenChange(false)} {...rest} />
    </Modal>
  );
}
