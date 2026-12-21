export type RecommendationPriority = "now" | "this_week" | "later";

/** One Rasheed recommendation, as the AI service produces it. */
export interface RasheedRecommendationItem {
  title: string;
  action: string;
  reason: string;
  priority: RecommendationPriority;
  success_measure: string;
  related_topics: string[];
}

export interface StudentRecommendation {
  id: number;
  /** The Project's public_id. Only present once the backend serializer exposes it — treat as possibly absent on an older deployed backend. */
  project?: string | null;
  subject: number | null;
  title: string;
  summary: string;
  /** Decimal, serialized as a string; `null` if not yet computed. */
  overall_score: string | null;
  strengths: string[];
  weaknesses: string[];
  /** Rasheed's structured recommendations (older rows may hold plain strings). */
  recommendations: Array<RasheedRecommendationItem | string>;
  /**
   * The backend's `next_best_action` is a Django `JSONField(default=dict)` —
   * genuinely a freeform object, not a string. Confirmed live in Phase 2.5
   * (a real value looked like `{action: "study_plan", label: "..."}`) — the
   * `string | null` type here previously caused a real "Objects are not
   * valid as a React child" crash on the recommendation detail page, which
   * rendered this field directly assuming it was plain text.
   */
  next_best_action: { label?: string; confidence_note?: string; [key: string]: unknown } | null;
  /** Also a freeform `JSONField(default=dict)` on the backend. */
  source_metrics: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
  updated_at: string;
}

export interface Summary {
  id: number;
  /** The Project's public_id. Only present once the backend serializer exposes it (see docs/AUTH_SECURITY.md §12-adjacent Phase 0 fix) — treat as possibly absent on an older deployed backend. */
  project?: string | null;
  source: number | null;
  collection: number | null;
  title: string;
  short_summary: string;
  detailed_summary: string;
  key_points: string[];
  important_terms: string[];
  covered_topics: string[];
  review_questions: string[];
  /** Kholasa's study cards; absent on summaries made before they were stored. */
  flashcards?: Array<{ front: string; back: string }>;
  source_references?: string[];
  /** Decimal, serialized as a string. */
  quality_score: string | null;
  created_at: string;
  updated_at?: string;
}

export interface Transcription {
  id: number;
  /** The Project's public_id. Only present once the backend serializer exposes it — treat as possibly absent on an older deployed backend. */
  project?: string | null;
  source: number;
  title: string;
  language: string;
  full_transcript: string;
  cleaned_transcript: string;
  segments?: unknown[];
  detected_topics: string[];
  duration_seconds: number;
  /** Decimal, serialized as a string. */
  confidence_score: string | null;
  created_at: string;
  updated_at?: string;
}
