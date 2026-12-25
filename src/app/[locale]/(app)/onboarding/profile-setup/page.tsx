"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import {
  profileFormSchema,
  toProfilePayload,
  type ProfileFormValues,
} from "@/features/health/faculty";
import { StudyStageFields } from "@/features/students/StudyStageFields";
import { useSetupStudentProfile } from "@/features/students/hooks/useStudentProfile";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/feedback/Toast";
import { FadeIn } from "@/components/motion/FadeIn";
import { useApiErrorMessage } from "@/lib/api/useApiErrorMessage";

export default function ProfileSetupPage() {
  const t = useTranslations();
  const apiErrorMessage = useApiErrorMessage();
  const router = useRouter();
  const { toast } = useToast();
  const setupProfile = useSetupStudentProfile();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: { student_category: "school", grade_level: "10", school_branch: "" },
  });

  const onSubmit = handleSubmit((values) => {
    const payload = toProfilePayload(values);
    setupProfile.mutate(payload, {
      onSuccess: () => router.push("/onboarding/subjects"),
      onError: (error) => toast({ title: apiErrorMessage(error), variant: "error" }),
    });
  });

  return (
    <FadeIn preset="slide-up" className="mx-auto max-w-lg">
      <PageHeader title={t("onboarding.profileSetup.title")} />

      <Card>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <StudyStageFields
            control={control}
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

          <Button type="submit" size="lg" loading={setupProfile.isPending} className="mt-2">
            {t("onboarding.profileSetup.submit")}
          </Button>
        </form>
      </Card>
    </FadeIn>
  );
}
