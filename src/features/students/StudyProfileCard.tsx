"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  defaultsFromProfile,
  profileFormSchema,
  toProfilePayload,
  type ProfileFormValues,
} from "@/features/health/faculty";
import { StudyStageFields } from "./StudyStageFields";
import { useEducationStages } from "@/features/subjects/hooks/useSubjects";
import { useStudentProfile, useUpdateStudentProfile } from "./hooks/useStudentProfile";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { LoadingState } from "@/components/feedback/LoadingState";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { useToast } from "@/components/feedback/Toast";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";

/** Edit the study profile after onboarding: student type, stage or study year, focus, goal and daily hours (same fields as the mobile app). */
export function StudyProfileCard() {
  const t = useTranslations();
  const apiErrorMessage = useApiErrorMessage();
  const { toast } = useToast();
  const profile = useStudentProfile();
  const stages = useEducationStages();
  const update = useUpdateStudentProfile();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { student_type: "school" },
  });

  useEffect(() => {
    if (!profile.data) return;
    reset(defaultsFromProfile(profile.data) as ProfileFormValues);
  }, [profile.data, reset]);

  const onSubmit = handleSubmit((values) => {
    const payload = stages.data ? toProfilePayload(values, stages.data.items) : null;
    if (!payload) {
      toast({ title: t("errors.UNKNOWN"), variant: "error" });
      return;
    }
    update.mutate(payload, {
      onSuccess: () => toast({ title: t("common.save"), variant: "success" }),
      onError: (error) => toast({ title: apiErrorMessage(error), variant: "error" }),
    });
  });

  if (profile.isPending || stages.isPending) return <LoadingState />;
  if (profile.isError || stages.isError) {
    return (
      <ApiErrorState
        error={profile.error ?? stages.error}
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
        <StudyStageFields
          stages={stages.data.items}
          control={control}
          register={register}
          setValue={setValue}
          errors={errors}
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
