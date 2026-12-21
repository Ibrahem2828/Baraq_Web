"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { profileSetupSchema, type ProfileSetupInput } from "@/lib/validation/onboarding";
import { useEducationStages } from "@/features/subjects/hooks/useSubjects";
import { useStudentProfile, useUpdateStudentProfile } from "./hooks/useStudentProfile";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { useToast } from "@/components/feedback/Toast";

/** Edit the study profile after onboarding: stage, grade, focus, goal and daily hours (same fields as the mobile app). */
export function StudyProfileCard() {
  const t = useTranslations();
  const { toast } = useToast();
  const profile = useStudentProfile();
  const stages = useEducationStages();
  const update = useUpdateStudentProfile();

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileSetupInput>({ resolver: zodResolver(profileSetupSchema) });

  useEffect(() => {
    if (!profile.data) return;
    const grade = Number(profile.data.grade_level);
    reset({
      education_stage: profile.data.education_stage ?? undefined,
      grade_level: Number.isFinite(grade) && grade > 0 ? grade : undefined,
      specialization: profile.data.specialization ?? "",
      study_goal: profile.data.study_goal ?? "",
      daily_study_hours: profile.data.daily_study_hours ?? undefined,
    } as Partial<ProfileSetupInput> as ProfileSetupInput);
  }, [profile.data, reset]);

  const onSubmit = handleSubmit((values) => {
    update.mutate(values, {
      onSuccess: () => toast({ title: t("common.save"), variant: "success" }),
      onError: () => toast({ title: t("errors.UNKNOWN"), variant: "error" }),
    });
  });

  if (profile.isPending || stages.isPending) return <LoadingState />;
  if (profile.isError || stages.isError) {
    return (
      <ErrorState
        title={t("errors.UNKNOWN")}
        retryLabel={t("common.retry")}
        onRetry={() => {
          void profile.refetch();
          void stages.refetch();
        }}
      />
    );
  }

  return (
    <Card className="max-w-lg">
      <h2 className="mb-4 text-lg font-bold text-[color:var(--color-ink)]">
        {t("settings.profile.studyTitle")}
      </h2>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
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
              options={stages.data.items.map((stage) => ({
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
          {...register("grade_level", { valueAsNumber: true })}
        />
        <Input
          label={t("onboarding.profileSetup.specialization")}
          {...register("specialization")}
        />
        <Input label={t("onboarding.profileSetup.studyGoal")} {...register("study_goal")} />
        <Input
          label={t("onboarding.profileSetup.dailyStudyHours")}
          type="number"
          min={1}
          max={24}
          error={errors.daily_study_hours ? t("common.requiredField") : undefined}
          {...register("daily_study_hours", {
            setValueAs: (value) => (value === "" || value === null ? undefined : Number(value)),
          })}
        />
        <Button
          type="submit"
          loading={update.isPending}
          disabled={!isDirty}
          className="mt-2 self-start"
        >
          {t("common.save")}
        </Button>
      </form>
    </Card>
  );
}
