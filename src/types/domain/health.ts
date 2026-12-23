import type { Faculty } from "./core";

export interface Exam {
  id: number;
  title: string;
  /** Calendar date, `YYYY-MM-DD`. */
  exam_date: string;
  subject: number | null;
  subject_name: string | null;
  created_at: string;
}

export interface ExamInput {
  title: string;
  exam_date: string;
  subject?: number;
}

export interface HealthReferenceTerm {
  term: string;
  term_ar: string;
  definition_ar: string;
  category: string;
}

export interface HealthReferenceDrugClass {
  name: string;
  name_ar: string;
  examples: string[];
  mechanism_ar: string;
  adverse_ar: string;
}

export interface HealthReference {
  disclaimer: { ar: string; en: string };
  terms: HealthReferenceTerm[];
  drug_classes: HealthReferenceDrugClass[];
}

export type HealthFaculty = Exclude<Faculty, "">;
