import { describe, expect, it } from "vitest";
import {
  MAX_RATING_COMMENT,
  MAX_RATING_REASONS,
  RATING_REASONS,
  buildFeedbackPayload,
  editorStateFromFeedback,
  matchesResultJob,
  ratingKindForJob,
  toggleReason,
} from "@/features/ai-jobs/rating";
import type { AIJobFeedbackRecord } from "@/features/ai-jobs/api/aiJobsApi";

const saved = (overrides: Partial<AIJobFeedbackRecord> = {}): AIJobFeedbackRecord => ({
  id: 1,
  rating: 4,
  is_helpful: true,
  feedback_type: "general",
  reason_codes: [],
  comment: "",
  created_at: "2026-12-23T00:00:00Z",
  updated_at: "2026-12-23T00:00:00Z",
  ...overrides,
});

describe("rating payload", () => {
  it("maps a high rating to helpful with no reasons and a trimmed comment", () => {
    expect(buildFeedbackPayload(5, "summary", ["incorrect", "too_long"], "  ممتاز  ")).toEqual({
      rating: 5,
      is_helpful: true,
      feedback_type: "general",
      reason_codes: [],
      comment: "ممتاز",
    });
  });

  it("maps low ratings through their reasons and drops reasons foreign to the kind", () => {
    expect(buildFeedbackPayload(2, "plan", ["incorrect", "too_hard"], "")).toEqual({
      rating: 2,
      is_helpful: false,
      feedback_type: "too_hard",
      reason_codes: ["too_hard"],
    });
    // A middle rating is neither helpful nor unhelpful, and sends no empty comment key.
    const middle = buildFeedbackPayload(3, "summary", ["unclear"], "   ");
    expect(middle).toEqual({
      rating: 3,
      is_helpful: null,
      feedback_type: "unclear",
      reason_codes: ["unclear"],
    });
    expect(middle).not.toHaveProperty("comment");
  });

  it("caps reasons and comment length, and toggling respects the cap", () => {
    const payload = buildFeedbackPayload(
      1,
      "summary",
      ["incorrect", "not_grounded", "unclear", "too_long", "too_short"],
      "x".repeat(MAX_RATING_COMMENT + 40),
    );
    expect(payload.reason_codes).toHaveLength(MAX_RATING_REASONS);
    expect(payload.comment).toHaveLength(MAX_RATING_COMMENT);
    let selected = toggleReason([], "incorrect");
    selected = toggleReason(selected, "unclear");
    selected = toggleReason(selected, "too_long");
    expect(toggleReason(selected, "too_short")).toEqual(selected);
    expect(toggleReason(selected, "unclear")).toEqual(["incorrect", "too_long"]);
    expect(RATING_REASONS.quiz).toContain("too_easy");
  });
});

describe("rating kinds and saved state", () => {
  it("derives the kind from the result type, then the character", () => {
    expect(ratingKindForJob({ character: "kholasa", result_type: "summary" })).toBe("summary");
    expect(ratingKindForJob({ character: "khota", result_type: "study_plan" })).toBe("plan");
    expect(ratingKindForJob({ character: "fahes", result_type: "quiz" })).toBe("quiz");
    expect(ratingKindForJob({ character: "rasheed", result_type: "recommendation" })).toBe("generic");
    expect(ratingKindForJob({ character: "kholasa" })).toBe("summary");
    expect(ratingKindForJob({})).toBe("generic");
  });

  it("restores the editor from a saved rating, keeping only allowed reasons for low ratings", () => {
    expect(
      editorStateFromFeedback(
        "summary",
        saved({ rating: 2, is_helpful: false, feedback_type: "incorrect", reason_codes: ["incorrect", "too_hard", "bogus"], comment: "ملاحظة" }),
      ),
    ).toEqual({ rating: 2, reasons: ["incorrect"], comment: "ملاحظة" });
    expect(editorStateFromFeedback("summary", saved({ rating: 5, reason_codes: ["incorrect"], comment: "رائع" }))).toEqual({
      rating: 5,
      reasons: [],
      comment: "رائع",
    });
  });
});

describe("matchesResultJob", () => {
  const job = {
    public_id: "11111111-1111-4111-8111-111111111111",
    character: "khota",
    status: "completed",
    result_type: "study_plan",
    result_id: 11,
  };
  it("accepts only a completed job that points at the exact result", () => {
    expect(matchesResultJob(job, "khota", "study_plan", 11)).toBe(true);
    expect(matchesResultJob({ ...job, status: "failed" }, "khota", "study_plan", 11)).toBe(false);
    expect(matchesResultJob({ ...job, character: "kholasa" }, "khota", "study_plan", 11)).toBe(false);
    expect(matchesResultJob({ ...job, result_type: "quiz" }, "khota", "study_plan", 11)).toBe(false);
    expect(matchesResultJob({ ...job, result_id: 12 }, "khota", "study_plan", 11)).toBe(false);
    expect(matchesResultJob({ ...job, public_id: "" }, "khota", "study_plan", 11)).toBe(false);
  });
});
