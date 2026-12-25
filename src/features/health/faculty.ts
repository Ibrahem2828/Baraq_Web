import { z } from "zod";
import type { EducationStage, Faculty, HealthFaculty } from "@/types/domain";

/** The three health faculties, in the order the student picks them. */
export const HEALTH_FACULTIES: readonly HealthFaculty[] = ["medicine", "pharmacy", "dentistry"];

/** What the student is: a school learner or one of the health faculties. */
export type StudentType = "school" | HealthFaculty;

export const STUDENT_TYPES: readonly StudentType[] = ["school", ...HEALTH_FACULTIES];

export function studentTypeOf(faculty: Faculty | null | undefined): StudentType {
  return faculty === "medicine" || faculty === "pharmacy" || faculty === "dentistry"
    ? faculty
    : "school";
}

export function facultyOfType(type: StudentType): Faculty {
  return type === "school" ? "" : type;
}

export function hasFaculty(faculty: Faculty | null | undefined): faculty is HealthFaculty {
  return studentTypeOf(faculty) !== "school";
}

/** School and baccalaureate stages (the stages with no faculty). */
export function schoolStages(stages: readonly EducationStage[]): EducationStage[] {
  return stages.filter((stage) => !stage.faculty);
}

/** Study years the backend offers for a faculty, ascending and unique. */
export function studyYearsFor(stages: readonly EducationStage[], faculty: HealthFaculty): number[] {
  const years = stages
    .filter((stage) => stage.faculty === faculty && typeof stage.study_year === "number")
    .map((stage) => stage.study_year as number);
  return [...new Set(years)].sort((a, b) => a - b);
}

/** The single stage that represents (faculty, year), or undefined when the backend has none. */
export function stageFor(
  stages: readonly EducationStage[],
  faculty: HealthFaculty,
  year: number,
): EducationStage | undefined {
  return stages.find((stage) => stage.faculty === faculty && stage.study_year === year);
}

/** Faculties that actually have at least one stage; hides a faculty the backend has not seeded. */
export function availableTypes(stages: readonly EducationStage[]): StudentType[] {
  return STUDENT_TYPES.filter((type) =>
    type === "school" ? schoolStages(stages).length > 0 : studyYearsFor(stages, type).length > 0,
  );
}

/**
 * Form shape. School keeps the existing stage + grade fields; a health
 * faculty replaces both with a study year that is mapped to a stage on submit.
 */
export const profileFormSchema = z
  .object({
    student_type: z.enum(["school", "medicine", "pharmacy", "dentistry"]),
    study_year: z.number().int().positive().optional(),
    education_stage: z.number().int().positive().optional(),
    grade_level: z.number().int().positive().optional(),
    specialization: z.string().optional().or(z.literal("")),
    study_goal: z.string().optional().or(z.literal("")),
    daily_study_hours: z.number().min(1).max(24).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.student_type === "school") {
      if (value.education_stage === undefined) {
        ctx.addIssue({ code: "custom", path: ["education_stage"], message: "required" });
      }
      if (value.grade_level === undefined) {
        ctx.addIssue({ code: "custom", path: ["grade_level"], message: "required" });
      }
    } else if (value.study_year === undefined) {
      ctx.addIssue({ code: "custom", path: ["study_year"], message: "required" });
    }
  });
export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export interface ProfilePayload {
  education_stage: number;
  grade_level: number;
  specialization?: string;
  study_goal?: string;
  daily_study_hours?: number;
}

/**
 * Maps the form to the API body. For a health faculty the stage id comes from
 * (faculty, year) and the grade is the year; returns null when the backend
 * has no such stage, so the caller can show an error instead of posting junk.
 */
export function toProfilePayload(
  values: ProfileFormValues,
  stages: readonly EducationStage[],
): ProfilePayload | null {
  const common = {
    specialization: values.specialization,
    study_goal: values.study_goal,
    daily_study_hours: values.daily_study_hours,
  };
  if (values.student_type === "school") {
    if (values.education_stage === undefined || values.grade_level === undefined) return null;
    return {
      education_stage: values.education_stage,
      grade_level: values.grade_level,
      ...common,
    };
  }
  if (values.study_year === undefined) return null;
  const stage = stageFor(stages, values.student_type, values.study_year);
  if (!stage) return null;
  return { education_stage: stage.id, grade_level: values.study_year, ...common };
}

/** Initial form values for an existing profile (settings) or a blank one. */
export function defaultsFromProfile(
  profile:
    | {
        faculty: Faculty;
        study_year: number | null;
        education_stage: number | null;
        grade_level: string;
        specialization: string | null;
        study_goal: string | null;
        daily_study_hours: number | null;
      }
    | undefined,
): Partial<ProfileFormValues> {
  const type = studentTypeOf(profile?.faculty);
  const grade = Number(profile?.grade_level);
  return {
    student_type: type,
    study_year: type === "school" ? undefined : (profile?.study_year ?? undefined),
    education_stage: profile?.education_stage ?? undefined,
    grade_level: type === "school" && Number.isFinite(grade) && grade > 0 ? grade : undefined,
    specialization: profile?.specialization ?? "",
    study_goal: profile?.study_goal ?? "",
    daily_study_hours: profile?.daily_study_hours ?? undefined,
  };
}

/** AI-result safety notice is shown only to students with a health faculty. */
export function shouldShowHealthNotice(profile: { faculty?: Faculty | null } | null | undefined) {
  return hasFaculty(profile?.faculty);
}
