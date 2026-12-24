import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AIJobFeedbackRecord } from "@/features/ai-jobs/api/aiJobsApi";
import {
  initialRatingDraft,
  ratingDraftReducer,
  ratingDraftView,
  useRatingDraft,
  type RatingDraftState,
} from "@/features/ai-jobs/hooks/useRatingDraft";
import { MAX_RATING_REASONS } from "@/features/ai-jobs/rating";

const saved = (overrides: Partial<AIJobFeedbackRecord> = {}): AIJobFeedbackRecord => ({
  id: 1,
  rating: 2,
  is_helpful: false,
  feedback_type: "not_grounded",
  reason_codes: ["not_grounded"],
  comment: "راجع الصفحة 4",
  created_at: "2026-12-23T00:00:00Z",
  updated_at: "2026-12-23T00:00:00Z",
  ...overrides,
});

describe("ratingDraftReducer", () => {
  it("starts as a visible, empty editor", () => {
    expect(initialRatingDraft).toEqual({
      hidden: false,
      editing: false,
      started: false,
      rating: 0,
      reasons: [],
      comment: "",
    });
    expect(ratingDraftView(initialRatingDraft, null)).toBe("editor");
  });

  it("keeps reasons when staying low and clears them when the rating turns positive", () => {
    let state = ratingDraftReducer(initialRatingDraft, { type: "choose", rating: 2 });
    expect(state).toMatchObject({ started: true, rating: 2, reasons: [] });

    state = ratingDraftReducer(state, { type: "toggleReason", code: "incorrect" });
    expect(state.reasons).toEqual(["incorrect"]);

    // 2 → 3 is still a low rating: the chosen reason stays.
    state = ratingDraftReducer(state, { type: "choose", rating: 3 });
    expect(state.reasons).toEqual(["incorrect"]);

    // 3 → 4 is positive: "what can be better" reasons are cleared.
    state = ratingDraftReducer(state, { type: "choose", rating: 4 });
    expect(state.reasons).toEqual([]);
    expect(state.rating).toBe(4);

    // Going back down does not resurrect the cleared reasons.
    state = ratingDraftReducer(state, { type: "choose", rating: 2 });
    expect(state.reasons).toEqual([]);
  });

  it("caps reasons at MAX_RATING_REASONS through toggleReason and allows deselecting", () => {
    const picks = ["incorrect", "not_grounded", "unclear", "too_long"] as const;
    let state: RatingDraftState = ratingDraftReducer(initialRatingDraft, {
      type: "choose",
      rating: 1,
    });
    for (const code of picks) {
      state = ratingDraftReducer(state, { type: "toggleReason", code });
    }

    expect(MAX_RATING_REASONS).toBe(3);
    expect(state.reasons).toEqual(["incorrect", "not_grounded", "unclear"]);

    const freed = ratingDraftReducer(state, { type: "toggleReason", code: "not_grounded" });
    expect(freed.reasons).toEqual(["incorrect", "unclear"]);
    const refilled = ratingDraftReducer(freed, { type: "toggleReason", code: "too_long" });
    expect(refilled.reasons).toEqual(["incorrect", "unclear", "too_long"]);
  });

  it("records the raw comment and marks the draft started", () => {
    const state = ratingDraftReducer(initialRatingDraft, {
      type: "setComment",
      comment: "  اختصر المثال الثاني  ",
    });
    expect(state).toMatchObject({ started: true, comment: "  اختصر المثال الثاني  ", rating: 0 });
  });

  it("prefills the editor from a saved record on beginEdit, keeping only allowed reasons", () => {
    const record = saved({
      reason_codes: ["not_grounded", "bogus", "incorrect", "unclear", "too_long"],
    });
    const state = ratingDraftReducer(initialRatingDraft, {
      type: "beginEdit",
      kind: "summary",
      saved: record,
    });

    expect(state).toMatchObject({
      editing: true,
      started: true,
      hidden: false,
      rating: 2,
      reasons: ["not_grounded", "incorrect", "unclear"],
      comment: "راجع الصفحة 4",
    });
    // Editing a saved rating keeps the editor open even though a record exists.
    expect(ratingDraftView(state, record)).toBe("editor");
  });

  it("drops reasons when beginEdit opens a saved positive rating", () => {
    const record = saved({ rating: 5, reason_codes: ["incorrect"], comment: "رائع" });
    const state = ratingDraftReducer(initialRatingDraft, {
      type: "beginEdit",
      kind: "summary",
      saved: record,
    });
    expect(state).toMatchObject({
      editing: true,
      started: true,
      rating: 5,
      reasons: [],
      comment: "رائع",
    });
  });

  it("markSaved returns to the saved/thanks view; reset clears the whole draft", () => {
    const record = saved();
    let state = ratingDraftReducer(initialRatingDraft, {
      type: "beginEdit",
      kind: "summary",
      saved: record,
    });
    state = ratingDraftReducer(state, { type: "choose", rating: 4 });
    state = ratingDraftReducer(state, { type: "setComment", comment: "أفضل بعد المراجعة" });

    state = ratingDraftReducer(state, { type: "markSaved" });
    expect(state).toMatchObject({
      editing: false,
      started: false,
      rating: 4,
      comment: "أفضل بعد المراجعة",
    });
    expect(
      ratingDraftView(
        state,
        saved({
          rating: 4,
          is_helpful: true,
          feedback_type: "general",
          reason_codes: [],
          comment: "أفضل بعد المراجعة",
        }),
      ),
    ).toBe("saved");
    // With no saved record the same state still renders the editor.
    expect(ratingDraftView(state, null)).toBe("editor");

    expect(ratingDraftReducer(state, { type: "reset" })).toEqual(initialRatingDraft);
  });

  it("dismiss hides the card regardless of saved data and reset restores it", () => {
    const hidden = ratingDraftReducer(initialRatingDraft, { type: "dismiss" });
    expect(hidden.hidden).toBe(true);
    expect(ratingDraftView(hidden, null)).toBe("hidden");
    expect(ratingDraftView(hidden, saved())).toBe("hidden");
    expect(ratingDraftReducer(hidden, { type: "reset" })).toEqual(initialRatingDraft);
  });
});

describe("useRatingDraft", () => {
  it("builds the payload from the current draft and exposes the shared reason cap", () => {
    const { result } = renderHook(() => useRatingDraft("summary"));
    expect(result.current.maxReasons).toBe(MAX_RATING_REASONS);
    expect(result.current.buildPayload()).toBeNull();

    act(() => result.current.choose(2));
    act(() => result.current.toggleReason("incorrect"));
    act(() => result.current.toggleReason("too_long"));
    act(() => result.current.setComment("  اختصر المثال الثاني  "));

    expect(result.current.buildPayload()).toEqual({
      rating: 2,
      is_helpful: false,
      feedback_type: "incorrect",
      reason_codes: ["incorrect", "too_long"],
      comment: "اختصر المثال الثاني",
    });
  });

  it("begins edit from a saved record, marks saved after submit, and resets", () => {
    const record = saved();
    const { result } = renderHook(() => useRatingDraft("summary"));

    act(() => result.current.beginEdit(record));
    expect(result.current).toMatchObject({
      editing: true,
      started: true,
      rating: 2,
      reasons: ["not_grounded"],
      comment: "راجع الصفحة 4",
    });
    expect(result.current.buildPayload()).toEqual({
      rating: 2,
      is_helpful: false,
      feedback_type: "not_grounded",
      reason_codes: ["not_grounded"],
      comment: "راجع الصفحة 4",
    });

    act(() => result.current.markSaved());
    expect(result.current.editing).toBe(false);
    expect(result.current.started).toBe(false);
    expect(ratingDraftView(result.current, record)).toBe("saved");

    act(() => result.current.reset());
    expect(result.current).toEqual(expect.objectContaining(initialRatingDraft));
    expect(result.current.buildPayload()).toBeNull();
  });
});
