"use client";

import { useCallback, useReducer } from "react";
import type { AIJobFeedbackRecord, AIJobFeedbackReason } from "../api/aiJobsApi";
import {
  MAX_RATING_REASONS,
  buildFeedbackPayload,
  editorStateFromFeedback,
  isLowRating,
  toggleReason,
  type RatingKind,
  type RatingValue,
} from "../rating";

/**
 * Draft state for one rating card. The reducer is pure so every transition
 * (star choice, reason chips, edit prefill, dismissal, save) is testable
 * without React, and all rating rules stay in `../rating`.
 */
export interface RatingDraftState {
  /** Dismissed by the student for this mount. */
  hidden: boolean;
  /** Editing an existing saved rating. */
  editing: boolean;
  /** The student has interacted with the draft (so a fresh card can hide). */
  started: boolean;
  rating: RatingValue | 0;
  reasons: AIJobFeedbackReason[];
  comment: string;
}

export const initialRatingDraft: RatingDraftState = {
  hidden: false,
  editing: false,
  started: false,
  rating: 0,
  reasons: [],
  comment: "",
};

export type RatingDraftAction =
  | { type: "choose"; rating: RatingValue }
  | { type: "toggleReason"; code: AIJobFeedbackReason }
  | { type: "setComment"; comment: string }
  | { type: "beginEdit"; kind: RatingKind; saved: AIJobFeedbackRecord }
  | { type: "dismiss" }
  | { type: "markSaved" }
  | { type: "reset" };

export function ratingDraftReducer(
  state: RatingDraftState,
  action: RatingDraftAction,
): RatingDraftState {
  switch (action.type) {
    case "choose":
      return {
        ...state,
        started: true,
        rating: action.rating,
        // A positive rating never carries "what can be better" reasons; a low
        // rating keeps whatever the student already picked.
        reasons: isLowRating(action.rating) ? state.reasons : [],
      };
    case "toggleReason":
      return {
        ...state,
        started: true,
        reasons: toggleReason(state.reasons, action.code),
      };
    case "setComment":
      return { ...state, started: true, comment: action.comment };
    case "beginEdit":
      return {
        ...state,
        ...editorStateFromFeedback(action.kind, action.saved),
        editing: true,
        started: true,
      };
    case "dismiss":
      return { ...state, hidden: true };
    case "markSaved":
      // Submission succeeded: drop back to the saved ("thanks") summary.
      return { ...state, editing: false, started: false };
    case "reset":
      return initialRatingDraft;
  }
}

export type RatingDraftView = "hidden" | "saved" | "editor";

/** Which surface the card shows: dismissed, saved summary, or the editor. */
export function ratingDraftView(
  state: RatingDraftState,
  saved: AIJobFeedbackRecord | null,
): RatingDraftView {
  if (state.hidden) return "hidden";
  if (saved && !state.editing && !state.started) return "saved";
  return "editor";
}

export function useRatingDraft(kind: RatingKind) {
  const [state, dispatch] = useReducer(ratingDraftReducer, initialRatingDraft);

  const choose = useCallback((rating: RatingValue) => dispatch({ type: "choose", rating }), []);
  const toggle = useCallback(
    (code: AIJobFeedbackReason) => dispatch({ type: "toggleReason", code }),
    [],
  );
  const setComment = useCallback(
    (comment: string) => dispatch({ type: "setComment", comment }),
    [],
  );
  const beginEdit = useCallback(
    (saved: AIJobFeedbackRecord) => dispatch({ type: "beginEdit", kind, saved }),
    [kind],
  );
  const dismiss = useCallback(() => dispatch({ type: "dismiss" }), []);
  const markSaved = useCallback(() => dispatch({ type: "markSaved" }), []);
  const reset = useCallback(() => dispatch({ type: "reset" }), []);

  const buildPayload = useCallback(
    () =>
      state.rating ? buildFeedbackPayload(state.rating, kind, state.reasons, state.comment) : null,
    [kind, state.rating, state.reasons, state.comment],
  );

  return {
    ...state,
    /** Maximum number of reason chips the draft accepts (enforced by `toggleReason`). */
    maxReasons: MAX_RATING_REASONS,
    choose,
    toggleReason: toggle,
    setComment,
    beginEdit,
    dismiss,
    markSaved,
    reset,
    buildPayload,
  };
}
