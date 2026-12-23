import type { AIJobFeedbackRecord, AIJobFeedbackInput, AIJobFeedbackReason, AIJobFeedbackType } from "./api/aiJobsApi";

/** Which kind of result the student is rating; decides the wording and the reason chips. */
export type RatingKind = "summary" | "plan" | "quiz" | "generic";

export const RATING_VALUES = [1, 2, 3, 4, 5] as const;
export type RatingValue = (typeof RATING_VALUES)[number];

export const MAX_RATING_REASONS = 3;
export const MAX_RATING_COMMENT = 300;

/**
 * Reasons a low or mixed rating can carry, per kind of result. The codes are
 * the shared vocabulary (backend FeedbackType choices and the AI service
 * FeedbackIssue enum); labels live in the i18n messages under
 * `aiJobs.feedback.reasons.<kind>.<code>`.
 */
export const RATING_REASONS: Record<RatingKind, readonly AIJobFeedbackReason[]> = {
  summary: ["incorrect", "not_grounded", "unclear", "too_long", "too_short", "other"],
  plan: ["too_hard", "not_grounded", "unclear", "too_long", "too_short", "other"],
  quiz: ["incorrect", "not_grounded", "too_hard", "too_easy", "unclear", "other"],
  generic: ["incorrect", "unclear", "other"],
};

export function isRatingValue(value: number): value is RatingValue {
  return Number.isInteger(value) && value >= 1 && value <= 5;
}

/** A rating of 1-3 asks what can be improved; 4-5 is a positive rating. */
export function isLowRating(rating: number): boolean {
  return rating >= 1 && rating <= 3;
}

export function toggleReason(
  selected: readonly AIJobFeedbackReason[],
  code: AIJobFeedbackReason,
): AIJobFeedbackReason[] {
  if (selected.includes(code)) return selected.filter((item) => item !== code);
  if (selected.length >= MAX_RATING_REASONS) return [...selected];
  return [...selected, code];
}

/**
 * Map the student's stars, chosen reasons and optional note onto the backend
 * feedback contract: rating 1-5, is_helpful (true for 4-5, false for 1-2,
 * unknown for 3), a single feedback_type derived from the first chosen reason,
 * the reason_codes list, and a trimmed comment when one was written.
 */
export function buildFeedbackPayload(
  rating: RatingValue,
  kind: RatingKind,
  selected: readonly AIJobFeedbackReason[],
  comment: string,
): AIJobFeedbackInput {
  const allowed = new Set<AIJobFeedbackReason>(RATING_REASONS[kind] ?? RATING_REASONS.generic);
  const codes = isLowRating(rating)
    ? Array.from(new Set(selected.filter((code) => allowed.has(code)))).slice(0, MAX_RATING_REASONS)
    : [];
  const feedbackType: AIJobFeedbackType = codes[0] ?? "general";
  const text = comment.trim().slice(0, MAX_RATING_COMMENT);
  return {
    rating,
    is_helpful: rating >= 4 ? true : rating <= 2 ? false : null,
    feedback_type: feedbackType,
    reason_codes: codes,
    ...(text ? { comment: text } : {}),
  };
}

/** The kind of a finished job; drives the rating card's wording and reasons. */
export function ratingKindForJob(job: { character?: string | null; result_type?: string | null }): RatingKind {
  if (job.result_type === "summary") return "summary";
  if (job.result_type === "study_plan") return "plan";
  if (job.result_type === "quiz") return "quiz";
  if (job.character === "kholasa") return "summary";
  if (job.character === "khota") return "plan";
  if (job.character === "fahes") return "quiz";
  return "generic";
}

/** The stored rating expressed as editor state (reasons limited to this kind's list). */
export function editorStateFromFeedback(
  kind: RatingKind,
  feedback: AIJobFeedbackRecord,
): { rating: RatingValue | 0; reasons: AIJobFeedbackReason[]; comment: string } {
  const rating = isRatingValue(feedback.rating) ? feedback.rating : 0;
  const allowed = new Set<AIJobFeedbackReason>(RATING_REASONS[kind] ?? RATING_REASONS.generic);
  const reasons = isLowRating(rating)
    ? Array.from(
        new Set(
          (feedback.reason_codes ?? []).filter((code): code is AIJobFeedbackReason =>
            allowed.has(code as AIJobFeedbackReason),
          ),
        ),
      ).slice(0, MAX_RATING_REASONS)
    : [];
  return { rating, reasons, comment: (feedback.comment ?? "").slice(0, MAX_RATING_COMMENT) };
}

type ResultJobLike = {
  public_id?: unknown;
  character?: unknown;
  status?: unknown;
  result_type?: unknown;
  result_id?: unknown;
};

/** A job is linked to a result only when every identity field agrees. */
export function matchesResultJob(
  job: ResultJobLike,
  character: string,
  resultType: "summary" | "study_plan" | "quiz",
  resultId: number,
): boolean {
  const id = job.result_id === null || job.result_id === undefined ? NaN : Number(job.result_id);
  return (
    job.character === character &&
    job.result_type === resultType &&
    job.status === "completed" &&
    Number.isSafeInteger(id) &&
    id > 0 &&
    id === resultId &&
    typeof job.public_id === "string" &&
    job.public_id.length > 0
  );
}
