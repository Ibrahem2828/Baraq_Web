export type AIJobCharacter = "fahes" | "khota" | "rasheed" | "kholasa" | "sada";
export type AIJobTaskType =
  | "fahes_generate_quiz"
  | "khota_generate_plan"
  | "rasheed_recommendations"
  | "kholasa_generate_summary"
  | "sada_transcribe_audio";
export type AIJobStatus =
  | "created"
  | "queued"
  | "submitted"
  | "processing"
  | "validating"
  | "output_ready"
  | "materializing"
  | "completed"
  | "failed"
  | "canceled";

/**
 * The public progress vocabulary, mapped server-side from the AI service's
 * private internal states. Deliberately not a percentage: the AI service
 * reports progress_percent as a constant 0 because its own percentages were
 * synthetic, so a number here would be invented twice over.
 */
export type AIJobProgressStage =
  | "queued"
  | "preparing"
  | "retrieving"
  | "generating"
  | "validating"
  | "finalizing"
  | "completed"
  | "failed"
  | "canceled";

export function isTerminalAIJobStatus(status: AIJobStatus): boolean {
  return status === "completed" || status === "failed" || status === "canceled";
}

export interface AIJob {
  public_id: string;
  character: AIJobCharacter;
  task_type: AIJobTaskType;
  status: AIJobStatus;
  /** What the job is actually doing right now, from the backend. */
  progress_stage: AIJobProgressStage;
  source: number | null;
  collection: number | null;
  subject: number | null;
  project: string | null;
  result_type: "quiz" | "study_plan" | "recommendation" | "summary" | "transcription" | null;
  result_id: number | null;
  error_code: string | null;
  error_message: string | null;
  /** Present on the detail read (`GET /ai/jobs/{id}/`), omitted from the list. */
  result_payload?: unknown;
  /** What the job was asked (source ids, the learner's instructions...). */
  input_payload?: { instructions?: string; learner_goal?: string; [key: string]: unknown };
  provider_account?: string;
  model_name?: string;
  input_tokens?: number;
  output_tokens?: number;
  /** Decimal, serialized as a string. */
  cost_usd?: string;
  submitted_at: string | null;
  created_at: string;
  updated_at: string;
  completed_at: string | null;
}
