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
  it("offers only the student types that have stages (other is a separate button)", () => {
    expect(availableTypes(stages)).toEqual(["school", "medicine", "pharmacy", "dentistry"]);
    expect(availableTypes(stages.filter((s) => s.faculty !== "pharmacy"))).toEqual([
      "school",
      "medicine",
      "dentistry",
    ]);
    expect(availableTypes([])).toEqual([]);
  });
  it("resolves the category from student_category first, then legacy faculty", () => {
    expect(studentTypeOf("")).toBe("school");
    expect(studentTypeOf(undefined)).toBe("school");
    expect(studentTypeOf(null)).toBe("school");
    expect(studentTypeOf("pharmacy")).toBe("pharmacy");
    expect(studentTypeOf("", "other")).toBe("other");
    expect(studentTypeOf("medicine", "school")).toBe("school");
    expect(studentTypeOf(null, "dentistry")).toBe("dentistry");
  });
});

describe("toProfilePayload", () => {
  it("sends only the faculty for a health student (no forced study year)", () => {
    const payload = toProfilePayload({
      student_category: "medicine",
      daily_study_hours: 4,
      specialization: "",
    });
    expect(payload).toEqual({
      student_category: "medicine",
      specialization: "",
      study_goal: undefined,
      daily_study_hours: 4,
    });
    expect(payload).not.toHaveProperty("grade_level");
    expect(payload).not.toHaveProperty("education_stage");
  });
  it("sends grade and branch for a Baccalaureate student", () => {
    const payload = toProfilePayload({
      student_category: "school",
      grade_level: "baccalaureate",
      school_branch: "scientific",
    });
    expect(payload).toMatchObject({
      student_category: "school",
      grade_level: "baccalaureate",
      school_branch: "scientific",
    });
  });
  it("drops the branch for grades 10 and 11", () => {
    const payload = toProfilePayload({
      student_category: "school",
      grade_level: "11",
      school_branch: "literary",
    });
    expect(payload).toMatchObject({ grade_level: "11", school_branch: "" });
  });
  it("ignores stale school fields when a university category is chosen", () => {
    const payload = toProfilePayload({
      student_category: "pharmacy",
      grade_level: "11",
      school_branch: "scientific",
    });
    expect(payload).toEqual({
      student_category: "pharmacy",
      specialization: undefined,
      study_goal: undefined,
      daily_study_hours: undefined,
    });
  });
  it("sends only the category for other", () => {
    const payload = toProfilePayload({
      student_category: "other",
      grade_level: "10",
      school_branch: "",
    });
    expect(payload).not.toHaveProperty("grade_level");
    expect(payload.student_category).toBe("other");
  });
});

describe("profileFormSchema", () => {
  it("requires a grade for school and a branch for baccalaureate", () => {
    expect(profileFormSchema.safeParse({ student_category: "school" }).success).toBe(false);
    expect(
      profileFormSchema.safeParse({ student_category: "school", grade_level: "10" }).success,
    ).toBe(true);
    expect(
      profileFormSchema.safeParse({ student_category: "school", grade_level: "baccalaureate" })
        .success,
    ).toBe(false);
    expect(
      profileFormSchema.safeParse({
        student_category: "school",
        grade_level: "baccalaureate",
        school_branch: "literary",
      }).success,
    ).toBe(true);
  });
  it("needs nothing beyond the category for a faculty or other", () => {
    expect(profileFormSchema.safeParse({ student_category: "medicine" }).success).toBe(true);
    expect(profileFormSchema.safeParse({ student_category: "other" }).success).toBe(true);
  });
  it("reports the missing field on its own path", () => {
    const result = profileFormSchema.safeParse({
      student_category: "school",
      grade_level: "baccalaureate",
    });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0].path).toEqual(["school_branch"]);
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
  it("pre-selects the faculty of a health student without any year", () => {
    const d = defaultsFromProfile({
      ...base,
      faculty: "medicine",
      student_category: "medicine",
      study_year: null,
    });
    expect(d).toMatchObject({
      student_category: "medicine",
      grade_level: undefined,
      school_branch: "",
    });
  });
  it("pre-selects school grade and branch from the new fields", () => {
    const d = defaultsFromProfile({
      ...base,
      faculty: "",
      student_category: "school",
      school_branch: "scientific",
      grade_level: "baccalaureate",
      study_year: null,
      education_stage: 1,
    });
    expect(d).toMatchObject({
      student_category: "school",
      grade_level: "baccalaureate",
      school_branch: "scientific",
    });
  });
  it("maps legacy numeric grades to the new school options", () => {
    expect(
      defaultsFromProfile({
        ...base,
        faculty: "",
        grade_level: "11",
        study_year: null,
        education_stage: 2,
      }),
    ).toMatchObject({ student_category: "school", grade_level: "11" });
    expect(
      defaultsFromProfile({
        ...base,
        faculty: "",
        grade_level: "12",
        study_year: null,
        education_stage: 2,
      }),
    ).toMatchObject({ student_category: "school", grade_level: "baccalaureate" });
  });
  it("keeps other and defaults to school with no profile", () => {
    expect(
      defaultsFromProfile({ ...base, faculty: "", student_category: "other", study_year: null })
        .student_category,
    ).toBe("other");
    expect(defaultsFromProfile(undefined)).toMatchObject({
      student_category: "school",
      grade_level: "10",
    });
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
