"use client";

import {
  Controller,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
  type UseFormSetValue,
} from "react-hook-form";
import { useTranslations } from "next-intl";
import { Select } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import type { EducationStage } from "@/types/domain";
import {
  availableTypes,
  schoolStages,
  studyYearsFor,
  type ProfileFormValues,
  type StudentType,
} from "@/features/health/faculty";

/**
 * The "who are you" part of the study profile, shared by onboarding and
 * settings: student type first, then either the school stage + grade (as
 * before) or a single study-year select for a health faculty.
 */
export function StudyStageFields({
  stages,
  control,
  register,
  setValue,
  errors,
}: {
  stages: readonly EducationStage[];
  control: Control<ProfileFormValues>;
  register: UseFormRegister<ProfileFormValues>;
  setValue: UseFormSetValue<ProfileFormValues>;
  errors: FieldErrors<ProfileFormValues>;
}) {
  const t = useTranslations();
  const type = useWatch({ control, name: "student_type" }) ?? "school";
  const types = availableTypes(stages);

  const select = (next: StudentType) => {
    setValue("student_type", next, { shouldDirty: true, shouldValidate: false });
    // The two branches use different fields; clear the other branch's values
    // so a stale stage or year can never be submitted.
    if (next === "school") {
      setValue("study_year", undefined, { shouldDirty: true });
    } else {
      setValue("education_stage", undefined, { shouldDirty: true });
      setValue("grade_level", undefined, { shouldDirty: true });
    }
  };

  return (
    <>
      <SegmentedControl<StudentType>
        label={t("health.studentType.label")}
        value={type}
        onChange={select}
        options={types.map((value) => ({ value, label: t(`health.studentType.${value}`) }))}
      />

      {type === "school" ? (
        <>
          <Controller
            name="education_stage"
            control={control}
            render={({ field }) => (
              <Select
                label={t("onboarding.profileSetup.educationStage")}
                placeholder={t("onboarding.profileSetup.educationStage")}
                value={field.value === undefined ? "" : String(field.value)}
                onChange={(event) =>
                  field.onChange(event.target.value === "" ? undefined : Number(event.target.value))
                }
                error={errors.education_stage ? t("common.requiredField") : undefined}
                options={schoolStages(stages).map((stage) => ({
                  value: String(stage.id),
                  label: stage.name,
                }))}
              />
            )}
          />
          <Input
            label={t("onboarding.profileSetup.gradeLevel")}
            type="number"
            min={1}
            error={errors.grade_level ? t("common.requiredField") : undefined}
            {...register("grade_level", {
              setValueAs: (value) => (value === "" || value == null ? undefined : Number(value)),
            })}
          />
        </>
      ) : (
        <Controller
          name="study_year"
          control={control}
          render={({ field }) => (
            <Select
              label={t("health.studyYear.label")}
              placeholder={t("health.studyYear.placeholder")}
              value={field.value === undefined ? "" : String(field.value)}
              onChange={(event) =>
                field.onChange(event.target.value === "" ? undefined : Number(event.target.value))
              }
              error={errors.study_year ? t("common.requiredField") : undefined}
              options={studyYearsFor(stages, type).map((year) => ({
                value: String(year),
                label: t("health.studyYear.option", { year: String(year) }),
              }))}
            />
          )}
        />
      )}
    </>
  );
}
