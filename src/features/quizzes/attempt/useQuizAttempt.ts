"use client";

import { useEffect, useRef, useState } from "react";
import type { AnswerQuestionInput } from "../api/quizzesApi";
import {
  useAbandonAttempt,
  useAnswerQuestion,
  useAttemptResult,
  useQuizAttempt as useQuizAttemptQuery,
  useSubmitAttempt,
} from "../hooks/useQuizzes";

/** Locally held answer for one question while the attempt is in progress. */
export interface LocalAnswer {
  selectedChoice?: number;
  textAnswer?: string;
}

/** Ticks down to zero from `started_at + limitMinutes`; `null` when the quiz has no time limit. */
export function useRemainingSeconds(
  startedAt: string | undefined,
  limitMinutes: number | null | undefined,
) {
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    if (!startedAt || !limitMinutes) {
      // Initial state is already `null` — nothing to reset here. A given
      // attempt's `started_at`/`time_limit_minutes` don't change after load,
      // so there's no case where this needs to un-set a previous value.
      return;
    }
    const deadline = new Date(startedAt).getTime() + limitMinutes * 60_000;
    function tick() {
      setRemaining(Math.max(0, Math.round((deadline - Date.now()) / 1000)));
    }
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [startedAt, limitMinutes]);

  return remaining;
}

export function formatSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/**
 * Builds the submit payload from the locally tracked answers. Returns
 * `undefined` when nothing was answered so the backend grades the recorded
 * answers as-is (same contract as the previous inline submit handler).
 */
export function buildSubmitPayload(
  answers: Record<number, LocalAnswer>,
): AnswerQuestionInput[] | undefined {
  const payload = Object.entries(answers).map(([questionId, value]) => ({
    question: Number(questionId),
    selected_choice: value.selectedChoice,
    text_answer: value.textAnswer,
  }));
  return payload.length > 0 ? payload : undefined;
}

/**
 * Everything the quiz-attempt screen needs to run an attempt: the attempt and
 * result queries, local answer state (seeded once from answers already
 * recorded on the server), the countdown, manual submit, one-shot
 * auto-submit at zero, and abandoning the attempt.
 *
 * Rendering lives in `QuizAttemptForm`, `QuizAttemptReview` and
 * `QuizAttemptAbandoned`; this hook has no JSX and no translated copy.
 */
export function useQuizAttempt(id: string) {
  const attempt = useQuizAttemptQuery(id);
  const answerQuestion = useAnswerQuestion(id);
  const submitAttempt = useSubmitAttempt(id);
  const abandonAttempt = useAbandonAttempt();

  const isSubmitted = attempt.data?.status === "submitted";
  const result = useAttemptResult(id, isSubmitted);

  const [answers, setAnswers] = useState<Record<number, LocalAnswer>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const initializedForAttempt = useRef<number | null>(null);
  const autoSubmitted = useRef(false);

  const remainingSeconds = useRemainingSeconds(
    attempt.data?.started_at,
    attempt.data?.quiz.time_limit_minutes,
  );

  // Seed local answer state from the attempt's already-recorded answers, once per attempt.
  useEffect(() => {
    if (!attempt.data || attempt.data.status !== "in_progress") return;
    if (initializedForAttempt.current === attempt.data.id) return;
    initializedForAttempt.current = attempt.data.id;
    const seeded: Record<number, LocalAnswer> = {};
    for (const answer of attempt.data.answers ?? []) {
      seeded[answer.question] = {
        selectedChoice: answer.selected_choice ?? undefined,
        textAnswer: answer.text_answer ?? undefined,
      };
    }
    setAnswers(seeded);
  }, [attempt.data]);

  function submit() {
    submitAttempt.mutate(buildSubmitPayload(answers));
  }

  // Auto-submit once the countdown reaches zero.
  useEffect(() => {
    if (
      remainingSeconds === 0 &&
      attempt.data?.status === "in_progress" &&
      !autoSubmitted.current &&
      !submitAttempt.isPending
    ) {
      autoSubmitted.current = true;
      submit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remainingSeconds, attempt.data?.status]);

  function recordChoice(questionId: number, choiceId: number) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], selectedChoice: choiceId },
    }));
    answerQuestion.mutate({ question: questionId, selected_choice: choiceId });
  }

  function recordTextAnswer(questionId: number, value: string) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], textAnswer: value },
    }));
    answerQuestion.mutate({ question: questionId, text_answer: value });
  }

  return {
    attempt,
    result,
    answers,
    questionIndex,
    setQuestionIndex,
    remainingSeconds,
    submit,
    recordChoice,
    recordTextAnswer,
    abandon: () => abandonAttempt.mutate(id),
    isSubmitting: submitAttempt.isPending,
    /** `null` is a real (unknown) failure, so render on `!== undefined`, not truthiness. */
    submitError: submitAttempt.isError ? submitAttempt.error : undefined,
    isAbandoning: abandonAttempt.isPending,
  };
}
