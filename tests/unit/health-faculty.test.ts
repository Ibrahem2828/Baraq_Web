import { describe, expect, it } from "vitest";
import {
  availableTypes,
  defaultsFromProfile,
  profileFormSchema,
  schoolStages,
  shouldShowHealthNotice,
  stageFor,
  studentTypeOf,
  studyYearsFor,
  toProfilePayload,
} from "@/features/health/faculty";
import type { EducationStage } from "@/types/domain";

function stage(
  id: number,
  faculty: EducationStage["faculty"],
  year: number | null,
): EducationStage {
  return {
    id,
    name: `stage ${id}`,
    description: "",
    order: id,
    is_active: true,
    faculty,
    study_year: year,
  };
}

const stages: EducationStage[] = [
  stage(1, "", null),
  stage(2, "", null),
  stage(10, "medicine", 1),
  stage(11, "medicine", 2),
  stage(12, "medicine", 6),
  stage(20, "pharmacy", 1),
  stage(21, "pharmacy", 5),
  stage(30, "dentistry", 3),
];

describe("stage helpers", () => {
  it("keeps only school stages for the school choice", () => {
    expect(schoolStages(stages).map((s) => s.id)).toEqual([1, 2]);
  });
  it("lists the years the backend offers for a faculty, ascending", () => {
    expect(studyYearsFor(stages, "medicine")).toEqual([1, 2, 6]);
    expect(studyYearsFor(stages, "pharmacy")).toEqual([1, 5]);
    expect(studyYearsFor([stage(5, "medicine", 4), stage(4, "medicine", 2)], "medicine")).toEqual([
      2, 4,
    ]);
  });
  it("finds the one stage for faculty + year", () => {
    expect(stageFor(stages, "medicine", 6)?.id).toBe(12);
    expect(stageFor(stages, "dentistry", 3)?.id).toBe(30);
    expect(stageFor(stages, "dentistry", 4)).toBeUndefined();
    expect(stageFor(stages, "pharmacy", 6)).toBeUndefined();
  });
  it("offers only the student types that have stages", () => {
    expect(availableTypes(stages)).toEqual(["school", "medicine", "pharmacy", "dentistry"]);
    expect(availableTypes(stages.filter((s) => s.faculty !== "pharmacy"))).toEqual([
      "school",
      "medicine",
      "dentistry",
    ]);
    expect(availableTypes([])).toEqual([]);
  });
  it("treats an empty or missing faculty as school", () => {
    expect(studentTypeOf("")).toBe("school");
    expect(studentTypeOf(undefined)).toBe("school");
    expect(studentTypeOf(null)).toBe("school");
    expect(studentTypeOf("pharmacy")).toBe("pharmacy");
  });
});

describe("toProfilePayload", () => {
  it("maps a health faculty and year to that stage id and a string-able grade", () => {
    const payload = toProfilePayload(
      { student_type: "medicine", study_year: 2, daily_study_hours: 4, specialization: "" },
      stages,
    );
    expect(payload).toMatchObject({ education_stage: 11, grade_level: 2, daily_study_hours: 4 });
  });
  it("passes the school stage and grade straight through", () => {
    const payload = toProfilePayload(
      { student_type: "school", education_stage: 2, grade_level: 9 },
      stages,
    );
    expect(payload).toMatchObject({ education_stage: 2, grade_level: 9 });
  });
  it("ignores a stale school stage when a faculty is chosen", () => {
    const payload = toProfilePayload(
      { student_type: "pharmacy", study_year: 5, education_stage: 1, grade_level: 12 },
      stages,
    );
    expect(payload).toMatchObject({ education_stage: 21, grade_level: 5 });
  });
  it("returns null when there is no matching stage or the year is missing", () => {
    expect(toProfilePayload({ student_type: "dentistry", study_year: 5 }, stages)).toBeNull();
    expect(toProfilePayload({ student_type: "medicine" }, stages)).toBeNull();
    expect(toProfilePayload({ student_type: "school", education_stage: 1 }, stages)).toBeNull();
  });
});

describe("profileFormSchema", () => {
  it("requires stage and grade for school", () => {
    expect(profileFormSchema.safeParse({ student_type: "school" }).success).toBe(false);
    expect(
      profileFormSchema.safeParse({ student_type: "school", education_stage: 1, grade_level: 3 })
        .success,
    ).toBe(true);
  });
  it("requires only the study year for a faculty", () => {
    expect(profileFormSchema.safeParse({ student_type: "medicine" }).success).toBe(false);
    const ok = profileFormSchema.safeParse({ student_type: "medicine", study_year: 3 });
    expect(ok.success).toBe(true);
  });
  it("reports the missing field on its own path", () => {
    const result = profileFormSchema.safeParse({ student_type: "dentistry" });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path).toEqual(["study_year"]);
  });
});

describe("defaultsFromProfile", () => {
  const base = {
    education_stage: 12,
    grade_level: "6",
    specialization: null,
    study_goal: null,
    daily_study_hours: 3,
  };
  it("pre-selects the faculty and year of a health student", () => {
    const d = defaultsFromProfile({ ...base, faculty: "medicine", study_year: 6 });
    expect(d).toMatchObject({ student_type: "medicine", study_year: 6, grade_level: undefined });
  });
  it("keeps stage and grade for a school student", () => {
    const d = defaultsFromProfile({ ...base, faculty: "", study_year: null, education_stage: 2 });
    expect(d).toMatchObject({ student_type: "school", education_stage: 2, grade_level: 6 });
  });
  it("defaults to school with no profile", () => {
    expect(defaultsFromProfile(undefined).student_type).toBe("school");
  });
});

describe("shouldShowHealthNotice", () => {
  it("is shown only for students with a health faculty", () => {
    expect(shouldShowHealthNotice({ faculty: "medicine" })).toBe(true);
    expect(shouldShowHealthNotice({ faculty: "pharmacy" })).toBe(true);
    expect(shouldShowHealthNotice({ faculty: "dentistry" })).toBe(true);
    expect(shouldShowHealthNotice({ faculty: "" })).toBe(false);
    expect(shouldShowHealthNotice({})).toBe(false);
    expect(shouldShowHealthNotice(undefined)).toBe(false);
    expect(shouldShowHealthNotice(null)).toBe(false);
  });
});
