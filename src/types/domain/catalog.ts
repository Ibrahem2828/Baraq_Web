/** Shapes returned by the Damascus University curriculum API (`/api/v1/catalog/...`). */

export type CatalogTrack = "medicine" | "pharmacy" | "dentistry";

export interface CatalogSubjectBrief {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  level: number | null;
  order: number;
  prerequisite_ids: number[];
}

export interface CatalogSubjectMapItem extends CatalogSubjectBrief {
  aliases: string[];
  description_ar: string;
  description_en: string;
  resources_count: number;
  summaries_count: number;
}

export interface CatalogCurriculum {
  track: CatalogTrack;
  track_name_ar: string;
  track_name_en: string;
  subjects: CatalogSubjectMapItem[];
}

export interface CatalogSummaryBrief {
  id: number;
  title: string;
  short_summary: string;
  language: string;
  updated_at: string;
}

export interface CatalogResource {
  id: number;
  kind: string;
  title_ar: string;
  title_en: string;
  description_ar: string;
  description_en: string;
  is_hosted: boolean;
  source_url: string;
  edition: string;
  order: number;
  approved_summaries: CatalogSummaryBrief[];
  approved_summary_count: number;
}

export interface CatalogSubjectDetail {
  id: number;
  slug: string;
  name_ar: string;
  name_en: string;
  level: number | null;
  order: number;
  description_ar: string;
  description_en: string;
  source_url: string;
  track: CatalogTrack;
  prerequisites: CatalogSubjectBrief[];
  unlocks: CatalogSubjectBrief[];
  resources: CatalogResource[];
}

export interface CatalogSummary {
  id: number;
  subject: CatalogSubjectBrief;
  resource: number | null;
  resource_title: string;
  resource_source_url: string;
  language: string;
  title: string;
  short_summary: string;
  detailed_summary: string;
  key_points: string[];
  important_terms: string[];
  covered_topics: string[];
  review_questions: string[];
  limitations: string[];
  flashcards: { front: string; back: string; source_references?: number[] }[];
  source_references: unknown[];
  created_at: string;
  updated_at: string;
}

export interface ProjectCatalogSuggestionPayload {
  subject: {
    id: number;
    slug: string;
    name_ar: string;
    name_en: string;
    level: number | null;
    description_ar: string;
    description_en: string;
  };
  resources: CatalogResource[];
  score: number;
}

export interface ProjectCatalogSuggestionResponse {
  suggestion: ProjectCatalogSuggestionPayload | null;
  accepted_subject?: CatalogSubjectBrief | null;
}

export interface CatalogAttachResponse {
  subject_id: number;
  added: number[];
  existing: number[];
}

export interface CatalogDismissResponse {
  subject_id: number;
  status: string;
}
