/**
 * Shared domain types, matching the Django backend's serializer field names
 * verbatim (see docs/WEB_API_CONTRACT_MAP.md). Cross-checked field-by-field
 * against the real OpenAPI schema pulled from a live backend instance in
 * Phase 2 (`API_DOCS_PUBLIC=true` locally — see docs/BACKEND_INTEGRATION_STATUS.md).
 * A recurring pattern the Phase 1 types got wrong throughout: **read**
 * responses (list/detail serializers) nest a summary object for FK fields
 * like `subject`/`quiz` (e.g. `{id, name, ...}`), while only **write**
 * request bodies (create/update inputs, defined per-feature in each
 * `*Api.ts` file) accept a bare numeric id for the same field. Decimal
 * fields (`score`, `percentage`, `cost_usd`, etc.) are serialized as
 * strings by DRF, not numbers — kept as `string` here to match.
 */

export type UserRole = "student" | "admin" | "support" | "super_admin";

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone_number: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

/** University health faculty; "" for school stages and for students without one. */
export type Faculty = "" | "medicine" | "pharmacy" | "dentistry";

export interface EducationStage {
  id: number;
  name: string;
  description: string;
  order: number;
  is_active: boolean;
  /** "" for school stages; one health stage exists per (faculty, study year). */
  faculty: Faculty;
  study_year: number | null;
}

export interface Subject {
  id: number;
  name: string;
  education_stage: number;
  education_stage_name: string;
  /** e.g. "الثالث الثانوي" — a free-text label, not a numeric grade. */
  grade_level: string;
  description: string;
  is_active: boolean;
}

export interface UserSubject {
  id: number;
  subject: Subject;
  created_at: string;
}

export type StudentCategory = "school" | "medicine" | "pharmacy" | "dentistry" | "other";
export type SchoolBranch = "scientific" | "literary";

export interface StudentProfile {
  id: number;
  education_stage: number | null;
  education_stage_name: string;
  grade_level: string;
  /** Simplified onboarding choice; "" on profiles created before it existed. */
  student_category?: StudentCategory | "" | null;
  school_branch?: SchoolBranch | "" | null;
  specialization: string | null;
  study_goal: string | null;
  daily_study_hours: number | null;
  is_setup_completed: boolean;
  /** The chosen health faculty (or the legacy stage's faculty); "" otherwise. */
  faculty: Faculty;
  study_year: number | null;
  created_at: string;
  updated_at: string;
}

export type ProjectStatus = "active" | "archived";

export interface Project {
  public_id: string;
  title: string;
  subject: number | null;
  goal: string | null;
  education_context: string | null;
  status: ProjectStatus;
  color: string | null;
  icon: string | null;
  source_count: number;
  ai_job_count: number;
  created_at: string;
  updated_at: string;
}
