import type { Subject } from "./core";

export type SourceType = "pdf" | "text" | "image" | "document" | "presentation" | "audio";
export type SourceStatus = "uploaded" | "processing" | "ready" | "failed";

export interface StudentSource {
  id: number;
  title: string;
  description: string | null;
  source_type: SourceType;
  status: SourceStatus;
  project: string | null;
  /** `null` unless a subject was set — a nested object, not a bare id (see file header note). */
  subject: Subject | null;
  subject_name: string;
  /** Writable FK — set this (a plain id) when moving a source between collections. */
  collection: number | null;
  collection_id: number | null;
  collection_name: string;
  /** Shared catalogue resource this source references, when attached from the university curriculum. */
  catalog_resource?: number | null;
  original_filename?: string;
  file_size?: number;
  mime_type?: string;
  extension?: string;
  file_url: string | null;
  extracted_text_preview: string | null;
  has_extracted_text: boolean;
  processing_error: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudentSourceCollection {
  id: number;
  name: string;
  description: string | null;
  subject: Subject | null;
  subject_name: string;
  project: string | null;
  color: string | null;
  icon: string | null;
  status: "active" | "archived";
  source_count: number;
  total_file_size: number;
  last_source_at: string | null;
  /** Only present on the detail read (`GET .../{id}/`), not the list. */
  sources?: StudentSource[];
  /** Freeform, backend-defined shape — same per-character capability map as the standalone `capabilities/` endpoint. */
  capabilities?: Record<string, unknown>;
  characters_summary?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}
