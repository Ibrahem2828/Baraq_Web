"use client";

import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormSetValue,
} from "react-hook-form";
import { useTranslations } from "next-intl";
import { Select } from "@/components/ui/Select";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import {
  SCHOOL_BRANCHES,
  SCHOOL_GRADES,
  STUDENT_TYPES,
  type ProfileFormValues,
  type StudentType,
} from "@/features/health/faculty";

/**
 * The "who are you" part of the study profile, shared by onboarding and
 * settings:
 *  - school: grade 10 / 11 / baccalaureate (+ branch for baccalaureate)
 *  - medicine / pharmacy / dentistry: just the faculty — no study year is
 *    forced; the whole curriculum is shown on one live map
 *  - other (a separate button): nothing else; no catalogue content
 */
export function StudyStageFields({
  control,
  setValue,
  errors,
}: {
  control: Control<ProfileFormValues>;
  setValue: UseFormSetValue<ProfileFormValues>;
  errors: FieldErrors<ProfileFormValues>;
}) {
  const t = useTranslations();
  const category = useWatch({ control, name: "student_category" }) ?? "school";
  const grade = useWatch({ control, name: "grade_level" });
  const type: StudentType = category;

  const select = (next: StudentType) => {
    setValue("student_category", next, { shouldDirty: true, shouldValidate: false });
    if (next === "school") {
      setValue("grade_level", grade ?? "10", { shouldDirty: true, shouldValidate: false });
    } else {
      setValue("grade_level", undefined, { shouldDirty: true, shouldValidate: false });
      setValue("school_branch", "", { shouldDirty: true, shouldValidate: false });
    }
  };

  return (
    <>
      <SegmentedControl<StudentType>
        label={t("health.studentType.label")}
        value={type}
        onChange={select}
        options={STUDENT_TYPES.map((value) => ({
          value,
          label: t(`health.studentType.${value}`),
        }))}
      />

      {type === "school" ? (
        <>
          <Controller
            name="grade_level"
            control={control}
            render={({ field }) => (
              <Select
                label={t("health.grade.label")}
                placeholder={t("health.grade.placeholder")}
                value={field.value ?? ""}
                onChange={(event) => {
                  const next = event.target.value === "" ? undefined : event.target.value;
                  field.onChange(next);
                  if (next !== "baccalaureate") {
                    setValue("school_branch", "", { shouldDirty: true });
                  }
                }}
                error={errors.grade_level ? t("common.requiredField") : undefined}
                options={SCHOOL_GRADES.map((value) => ({
                  value,
                  label: t(`health.grade.${value}`),
                }))}
              />
            )}
          />
          {grade === "baccalaureate" ? (
            <Controller
              name="school_branch"
              control={control}
              render={({ field }) => (
                <Select
                  label={t("health.branch.label")}
                  placeholder={t("health.branch.placeholder")}
                  value={field.value ?? ""}
                  onChange={(event) => field.onChange(event.target.value)}
                  error={errors.school_branch ? t("common.requiredField") : undefined}
                  options={SCHOOL_BRANCHES.map((value) => ({
                    value,
                    label: t(`health.branch.${value}`),
                  }))}
                />
              )}
            />
          ) : null}
        </>
      ) : null}

      {type !== "school" && type !== "other" ? (
        <p
          role="note"
          className="rounded-[var(--radius-lg)] bg-[color:var(--color-bg-soft)] p-3 text-sm text-[color:var(--color-ink-soft)]"
        >
          {t("health.studentType.noYearHint")}
        </p>
      ) : null}

      {type !== "other" ? (
        <button
          type="button"
          onClick={() => select("other")}
          className="self-start text-sm font-semibold text-[color:var(--color-accent)] underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent-solid)] focus-visible:outline-none"
        >
          {t("health.studentType.otherButton")}
        </button>
      ) : (
        <p
          role="note"
          className="rounded-[var(--radius-lg)] bg-[color:var(--color-bg-soft)] p-3 text-sm text-[color:var(--color-ink-soft)]"
        >
          {t("health.studentType.otherHint")}
        </p>
      )}
    </>
  );
}
