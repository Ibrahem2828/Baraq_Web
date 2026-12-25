import { z } from "zod";
import type {
  EducationStage,
  Faculty,
  HealthFaculty,
  SchoolBranch,
  StudentCategory,
} from "@/types/domain";

/** The three health faculties, in the order the student picks them. */
export const HEALTH_FACULTIES: readonly HealthFaculty[] = ["medicine", "pharmacy", "dentistry"];

/** What the student is: a school learner, a health-faculty student, or "other". */
export type StudentType = "school" | HealthFaculty | "other";

/** The options shown in the segmented control; "other" has its own separate button. */
export type SegmentedStudentType = Exclude<StudentType, "other">;
export const STUDENT_TYPES: readonly SegmentedStudentType[] = ["school", ...HEALTH_FACULTIES];

/** School grades offered by the simplified onboarding. */
export const SCHOOL_GRADES = ["10", "11", "baccalaureate"] as const;
export type SchoolGrade = (typeof SCHOOL_GRADES)[number];

export const SCHOOL_BRANCHES: readonly SchoolBranch[] = ["scientific", "literary"];

function isCategory(value: unknown): value is StudentCategory {
  return (
    value === "school" ||
    value === "medicine" ||
    value === "pharmacy" ||
    value === "dentistry" ||
    value === "other"
  );
}

/**
 * Resolves the onboarding category. The explicit `student_category` wins; older
 * profiles that predate it fall back to the education stage's faculty (with
 * anything that is not a health faculty treated as school).
 */
export function studentTypeOf(
  faculty: Faculty | null | undefined,
  category?: StudentCategory | "" | null,
): StudentType {
  if (isCategory(category)) return category;
  return faculty === "medicine" || faculty === "pharmacy" || faculty === "dentistry"
    ? faculty
    : "school";
}

export function facultyOfType(type: StudentType): Faculty {
  return type === "school" || type === "other" ? "" : type;
}

export function hasFaculty(faculty: Faculty | null | undefined): faculty is HealthFaculty {
  return faculty === "medicine" || faculty === "pharmacy" || faculty === "dentistry";
}

export function isHealthCategory(category: unknown): category is HealthFaculty {
  return category === "medicine" || category === "pharmacy" || category === "dentistry";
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
 * Form shape. A health-faculty student only chooses the faculty (no study
 * year is forced); a school student chooses grade 10, 11 or baccalaureate
 * (plus the baccalaureate branch); "other" has no further questions.
 */
export const profileFormSchema = z
  .object({
    student_category: z.enum(["school", "medicine", "pharmacy", "dentistry", "other"]),
    grade_level: z.enum(["10", "11", "baccalaureate"]).optional(),
    school_branch: z.enum(["scientific", "literary"]).optional().or(z.literal("")),
    specialization: z.string().optional().or(z.literal("")),
    study_goal: z.string().optional().or(z.literal("")),
    daily_study_hours: z.number().min(1).max(24).optional(),
  })
  .superRefine((value, ctx) => {
    if (value.student_category !== "school") return;
    if (value.grade_level === undefined) {
      ctx.addIssue({ code: "custom", path: ["grade_level"], message: "required" });
      return;
    }
    if (value.grade_level === "baccalaureate" && !value.school_branch) {
      ctx.addIssue({ code: "custom", path: ["school_branch"], message: "required" });
    }
  });
export type ProfileFormValues = z.infer<typeof profileFormSchema>;

export interface ProfilePayload {
  student_category: StudentCategory;
  grade_level?: string;
  school_branch?: SchoolBranch | "";
  specialization?: string;
  study_goal?: string;
  daily_study_hours?: number;
}

/** Maps the form to the API body (no stage id: the server derives school stages). */
export function toProfilePayload(values: ProfileFormValues): ProfilePayload {
  const common = {
    specialization: values.specialization,
    study_goal: values.study_goal,
    daily_study_hours: values.daily_study_hours,
  };
  if (values.student_category === "school") {
    return {
      student_category: "school",
      grade_level: values.grade_level,
      school_branch:
        values.grade_level === "baccalaureate" ? (values.school_branch ?? "") : "",
      ...common,
    };
  }
  return { student_category: values.student_category, ...common };
}

function gradeFromProfile(profile: {
  grade_level: string;
  education_stage_name?: string;
}): SchoolGrade {
  const raw = (profile.grade_level ?? "").trim();
  if (raw === "10" || raw === "11" || raw === "baccalaureate") return raw;
  if (profile.education_stage_name === "بكالوريا") return "baccalaureate";
  const numeric = Number(raw);
  if (Number.isFinite(numeric)) {
    if (numeric >= 12) return "baccalaureate";
    if (numeric === 11) return "11";
    return "10";
  }
  return "10";
}

/** Initial form values for an existing profile (settings) or a blank one. */
export function defaultsFromProfile(
  profile:
    | {
        student_category?: StudentCategory | "" | null;
        school_branch?: SchoolBranch | "" | null;
        faculty?: Faculty | null;
        study_year: number | null;
        education_stage: number | null;
        education_stage_name?: string;
        grade_level: string;
        specialization: string | null;
        study_goal: string | null;
        daily_study_hours: number | null;
      }
    | undefined,
): Partial<ProfileFormValues> {
  const type = studentTypeOf(profile?.faculty, profile?.student_category);
  const branch =
    profile?.school_branch === "scientific" || profile?.school_branch === "literary"
      ? profile.school_branch
      : "";
  const common = {
    specialization: profile?.specialization ?? "",
    study_goal: profile?.study_goal ?? "",
    daily_study_hours: profile?.daily_study_hours ?? undefined,
  };
  if (type === "school") {
    return {
      student_category: "school",
      grade_level: profile ? gradeFromProfile({ ...profile, education_stage_name: profile.education_stage_name }) : "10",
      school_branch: branch,
      ...common,
    };
  }
  return {
    student_category: type,
    grade_level: undefined,
    school_branch: "",
    ...common,
  };
}

/** AI-result safety notice is shown only to students with a health faculty. */
export function shouldShowHealthNotice(profile: { faculty?: Faculty | null } | null | undefined) {
  return hasFaculty(profile?.faculty);
}
