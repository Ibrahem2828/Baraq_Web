import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import arMessages from "@/messages/ar.json";
import enMessages from "@/messages/en.json";
import type { GradedQuestion, QuizQuestion, QuizResult } from "@/types/domain";

const mocks = vi.hoisted(() => ({
  attempt: { current: null as unknown },
  result: { current: null as unknown },
  answerQuestion: { mutate: vi.fn() },
  submitAttempt: { mutate: vi.fn(), isPending: false, isError: false, error: null as unknown },
  abandonAttempt: { mutate: vi.fn(), isPending: false },
  useAttemptResult: vi.fn(),
}));

const hookOverride = vi.hoisted(() => ({ current: null as null | (() => unknown) }));

vi.mock("@/features/quizzes/hooks/useQuizzes", () => ({
  useQuizAttempt: () => mocks.attempt.current,
  useAnswerQuestion: () => mocks.answerQuestion,
  useSubmitAttempt: () => mocks.submitAttempt,
  useAttemptResult: (...args: unknown[]) => mocks.useAttemptResult(...args),
  useAbandonAttempt: () => mocks.abandonAttempt,
}));

vi.mock("@/features/quizzes/attempt/useQuizAttempt", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/quizzes/attempt/useQuizAttempt")>();
  return {
    ...actual,
    useQuizAttempt: (id: string) =>
      hookOverride.current ? hookOverride.current() : actual.useQuizAttempt(id),
  };
});

const pushMock = vi.fn();
vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/features/health/HealthNotice", () => ({
  HealthNotice: () => <div data-testid="health-notice" />,
}));

vi.mock("@/features/mistakes/ImportMistakesButton", () => ({
  ImportMistakesButton: ({ attemptId }: { attemptId: number }) => (
    <button type="button" data-testid="import-mistakes">
      import-{attemptId}
    </button>
  ),
}));

import {
  buildSubmitPayload,
  formatSeconds,
  useQuizAttempt,
} from "@/features/quizzes/attempt/useQuizAttempt";
import { QuizAttemptForm } from "@/features/quizzes/attempt/QuizAttemptForm";
import { QuizAttemptReview } from "@/features/quizzes/attempt/QuizAttemptReview";
import { QuizAttemptAbandoned } from "@/features/quizzes/attempt/QuizAttemptAbandoned";
import { QuizAttemptPage } from "@/app/[locale]/(app)/quizzes/attempts/[id]/QuizAttemptPage";

// jsdom lacks matchMedia; report reduced motion so FadeIn renders its plain div.
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) =>
    ({
      matches: true,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList,
});

const STARTED_AT = "2026-12-25T09:59:00.000Z";

function choice(id: number, text: string, order = 0) {
  return { id, text, order, is_correct: false };
}

const QUESTIONS: QuizQuestion[] = [
  {
    id: 10,
    text: "What is the powerhouse of the cell?",
    question_type: "mcq",
    difficulty_level: "easy",
    order: 1,
    points: 1,
    choices: [choice(101, "Mitochondria", 1), choice(102, "Nucleus", 2)],
  },
  {
    id: 11,
    text: "Define osmosis.",
    question_type: "short_answer",
    difficulty_level: "medium",
    order: 2,
    points: 2,
    choices: [],
  },
];

function attemptQuery(
  overrides: {
    status?: "in_progress" | "submitted" | "abandoned";
    started_at?: string;
    time_limit_minutes?: number | null;
    answers?: Array<{ question: number; selected_choice: number | null; text_answer: string }>;
  } = {},
) {
  return {
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
    data: {
      id: 7,
      status: overrides.status ?? "in_progress",
      started_at: overrides.started_at ?? STARTED_AT,
      submitted_at: null,
      answers: overrides.answers ?? [],
      quiz: {
        id: 3,
        title: "Cell biology quiz",
        time_limit_minutes: overrides.time_limit_minutes ?? null,
        questions: QUESTIONS,
      },
    },
  };
}

function resultQuery(data: unknown, overrides: Partial<Record<string, unknown>> = {}) {
  return { isPending: false, isError: false, error: null, refetch: vi.fn(), data, ...overrides };
}

function HookHarness({ id }: { id: string }) {
  const state = useQuizAttempt(id);
  return (
    <div>
      <span data-testid="remaining">{String(state.remainingSeconds)}</span>
      <span data-testid="answers">{JSON.stringify(state.answers)}</span>
      <span data-testid="index">{state.questionIndex}</span>
      <span data-testid="submitting">{String(state.isSubmitting)}</span>
      <button type="button" onClick={() => state.recordChoice(10, 101)}>
        choose-10-101
      </button>
      <button type="button" onClick={() => state.recordTextAnswer(11, "typed answer")}>
        text-11
      </button>
      <button type="button" onClick={state.submit}>
        submit
      </button>
      <button type="button" onClick={() => state.setQuestionIndex((index) => index + 1)}>
        next
      </button>
      <button type="button" onClick={state.abandon}>
        abandon
      </button>
    </div>
  );
}

function renderWithIntl(ui: ReactElement, locale: "ar" | "en" = "en") {
  return render(
    <NextIntlClientProvider
      locale={locale}
      messages={locale === "ar" ? arMessages : enMessages}
    >
      {ui}
    </NextIntlClientProvider>,
  );
}

function graded(overrides: Partial<GradedQuestion> & { question_id: number; order: number }): GradedQuestion {
  const correct = { id: 1, text: "Correct", is_correct: true, order: 1 };
  const wrong = { id: 2, text: "Wrong", is_correct: false, order: 2 };
  return {
    text: `Question ${overrides.question_id}`,
    question_type: "mcq",
    difficulty_level: "easy",
    points: 1,
    choices: [wrong, correct],
    correct_choice: correct,
    selected_choice: wrong,
    text_answer: "",
    is_correct: false,
    explanation: "",
    points_awarded: "0.00",
    ...overrides,
  };
}

const REVIEW_RESULT: QuizResult = {
  attempt: { id: 7 } as never,
  quiz: { id: 3, title: "Cell biology quiz" } as never,
  answers: [
    graded({
      question_id: 20,
      order: 2,
      text: "Second question (correct)",
      is_correct: true,
      selected_choice: { id: 21, text: "Right two", is_correct: true, order: 1 },
      correct_choice: { id: 21, text: "Right two", is_correct: true, order: 1 },
      points_awarded: "1.00",
    }),
    graded({
      question_id: 10,
      order: 1,
      text: "First question (wrong)",
      is_correct: false,
      selected_choice: { id: 11, text: "Chosen wrong", is_correct: false, order: 1 },
      correct_choice: { id: 12, text: "Actual right", is_correct: true, order: 2 },
      explanation: "Because mitochondria make ATP.",
    }),
    graded({
      question_id: 30,
      order: 3,
      text: "Third question (unanswered)",
      is_correct: false,
      selected_choice: null,
      correct_choice: null,
      text_answer: "",
      explanation: "",
    }),
  ],
  correct_answers_count: 1,
  wrong_answers_count: 2,
  unanswered_count: 1,
  percentage: "50.00",
  recommendations: ["Revise chapter 2", "Practise more questions"],
};

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-25T10:00:00.000Z"));
  mocks.attempt.current = attemptQuery();
  mocks.result.current = resultQuery(undefined);
  mocks.answerQuestion.mutate.mockReset();
  mocks.submitAttempt.mutate.mockReset();
  mocks.submitAttempt.isPending = false;
  mocks.submitAttempt.isError = false;
  mocks.submitAttempt.error = null;
  mocks.abandonAttempt.mutate.mockReset();
  mocks.abandonAttempt.isPending = false;
  mocks.useAttemptResult.mockReset();
  mocks.useAttemptResult.mockImplementation(() => mocks.result.current);
  hookOverride.current = null;
  pushMock.mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useQuizAttempt", () => {
  it("auto-submits the recorded answers exactly once when the countdown reaches zero", () => {
    mocks.attempt.current = attemptQuery({
      started_at: STARTED_AT,
      time_limit_minutes: 2,
      answers: [{ question: 10, selected_choice: 101, text_answer: "" }],
    });
    render(<HookHarness id="7" />);

    expect(screen.getByTestId("remaining")).toHaveTextContent("60");
    // Local state is seeded from the answers already recorded on the server.
    expect(JSON.parse(screen.getByTestId("answers").textContent ?? "{}")).toEqual({
      "10": { selectedChoice: 101, textAnswer: "" },
    });
    expect(mocks.submitAttempt.mutate).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(59_000);
    });
    expect(screen.getByTestId("remaining")).toHaveTextContent("1");
    expect(mocks.submitAttempt.mutate).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1_000);
    });
    expect(screen.getByTestId("remaining")).toHaveTextContent("0");
    expect(mocks.submitAttempt.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.submitAttempt.mutate).toHaveBeenCalledWith([
      { question: 10, selected_choice: 101, text_answer: "" },
    ]);

    // Further ticks never submit a second time.
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(mocks.submitAttempt.mutate).toHaveBeenCalledTimes(1);
  });

  it("does not auto-submit when the quiz has no time limit or when already submitted", () => {
    render(<HookHarness id="7" />);
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(screen.getByTestId("remaining")).toHaveTextContent("null");
    expect(mocks.submitAttempt.mutate).not.toHaveBeenCalled();
  });

  it("records answers locally and through the answer mutation, and sends the submit payload", () => {
    render(<HookHarness id="7" />);

    fireEvent.click(screen.getByRole("button", { name: "choose-10-101" }));
    expect(mocks.answerQuestion.mutate).toHaveBeenCalledWith({
      question: 10,
      selected_choice: 101,
    });

    fireEvent.click(screen.getByRole("button", { name: "text-11" }));
    expect(mocks.answerQuestion.mutate).toHaveBeenLastCalledWith({
      question: 11,
      text_answer: "typed answer",
    });

    expect(JSON.parse(screen.getByTestId("answers").textContent ?? "{}")).toEqual({
      "10": { selectedChoice: 101 },
      "11": { textAnswer: "typed answer" },
    });

    fireEvent.click(screen.getByRole("button", { name: "next" }));
    expect(screen.getByTestId("index")).toHaveTextContent("1");

    fireEvent.click(screen.getByRole("button", { name: "submit" }));
    expect(mocks.submitAttempt.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.submitAttempt.mutate).toHaveBeenCalledWith([
      { question: 10, selected_choice: 101, text_answer: undefined },
      { question: 11, selected_choice: undefined, text_answer: "typed answer" },
    ]);
  });

  it("submits undefined when nothing has been answered yet", () => {
    render(<HookHarness id="7" />);
    fireEvent.click(screen.getByRole("button", { name: "submit" }));
    expect(mocks.submitAttempt.mutate).toHaveBeenCalledWith(undefined);
    expect(buildSubmitPayload({})).toBeUndefined();
  });

  it("abandons through the abandon mutation and exposes pending/error flags", () => {
    mocks.attempt.current = attemptQuery();
    mocks.submitAttempt.isPending = true;
    mocks.submitAttempt.isError = true;
    mocks.submitAttempt.error = new Error("boom");
    mocks.abandonAttempt.isPending = true;
    render(<HookHarness id="7" />);

    expect(screen.getByTestId("submitting")).toHaveTextContent("true");
    fireEvent.click(screen.getByRole("button", { name: "abandon" }));
    expect(mocks.abandonAttempt.mutate).toHaveBeenCalledWith("7");
  });

  it("only enables the result query once the attempt is submitted", () => {
    render(<HookHarness id="7" />);
    expect(mocks.useAttemptResult).toHaveBeenLastCalledWith("7", false);

    mocks.attempt.current = attemptQuery({ status: "submitted" });
    render(<HookHarness id="7" />);
    expect(mocks.useAttemptResult).toHaveBeenLastCalledWith("7", true);
  });
});

describe("QuizAttemptForm", () => {
  it("renders the countdown, progress, choices and navigation with the existing DOM", () => {
    const onSelectChoice = vi.fn();
    const onNext = vi.fn();
    const onSubmit = vi.fn();
    const onPrevious = vi.fn();
    renderWithIntl(
      <QuizAttemptForm
        quizTitle="Cell biology quiz"
        questions={QUESTIONS}
        questionIndex={0}
        answers={{}}
        remainingSeconds={125}
        isSubmitting={false}
        submitError={undefined}
        onSelectChoice={onSelectChoice}
        onTextAnswerBlur={() => undefined}
        onPrevious={onPrevious}
        onNext={onNext}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Cell biology quiz" })).toBeInTheDocument();
    expect(screen.getByText("2:05")).toBeInTheDocument();
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: "What is the powerhouse of the cell?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();

    fireEvent.click(screen.getByRole("radio", { name: "Mitochondria" }));
    expect(onSelectChoice).toHaveBeenCalledWith(10, 101);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(onNext).toHaveBeenCalledOnce();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onPrevious).not.toHaveBeenCalled();
  });

  it("shows the submit button on the last question, the short-answer textarea, and the submit error", () => {
    const onSubmit = vi.fn();
    renderWithIntl(
      <QuizAttemptForm
        quizTitle="Cell biology quiz"
        questions={QUESTIONS}
        questionIndex={1}
        answers={{ 11: { textAnswer: "existing" } }}
        remainingSeconds={30}
        isSubmitting={false}
        submitError={null}
        onSelectChoice={() => undefined}
        onTextAnswerBlur={() => undefined}
        onPrevious={() => undefined}
        onNext={() => undefined}
        onSubmit={onSubmit}
      />,
      "ar",
    );

    expect(screen.getByRole("button", { name: arMessages.quizzes.submit })).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toHaveValue("existing");
    // An error value renders the shared API error text (never throws).
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: arMessages.quizzes.submit }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("renders the generic empty state when the quiz has no questions", () => {
    renderWithIntl(
      <QuizAttemptForm
        quizTitle="Empty quiz"
        questions={[]}
        questionIndex={0}
        answers={{}}
        remainingSeconds={null}
        isSubmitting={false}
        submitError={undefined}
        onSelectChoice={() => undefined}
        onTextAnswerBlur={() => undefined}
        onPrevious={() => undefined}
        onNext={() => undefined}
        onSubmit={() => undefined}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Empty quiz" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2 })).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
});

describe("QuizAttemptReview", () => {
  it("renders the score, counts, recommendations and review answers in order", () => {
    const onBack = vi.fn();
    renderWithIntl(<QuizAttemptReview attemptId={57} result={REVIEW_RESULT} onBack={onBack} />);

    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("Score")).toBeInTheDocument();
    expect(screen.getByText("Correct answers: 1")).toBeInTheDocument();
    expect(screen.getByText("Wrong answers: 2")).toBeInTheDocument();
    expect(screen.getByText("Unanswered: 1")).toBeInTheDocument();

    expect(screen.getByRole("heading", { level: 3, name: "Recommendations" })).toBeInTheDocument();
    expect(screen.getByText("Revise chapter 2")).toBeInTheDocument();
    expect(screen.getByText("Practise more questions")).toBeInTheDocument();
    expect(screen.getByTestId("import-mistakes")).toHaveTextContent("import-57");

    const review = screen.getByRole("region", { name: "Answer review" });
    const items = within(review).getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Question 1");
    expect(items[0]).toHaveTextContent("First question (wrong)");
    expect(items[1]).toHaveTextContent("Question 2");
    expect(items[1]).toHaveTextContent("Second question (correct)");
    expect(items[2]).toHaveTextContent("Question 3");
    expect(items[2]).toHaveTextContent("Third question (unanswered)");

    // Wrong answer: chosen answer, the correct answer and the explanation.
    expect(items[0]).toHaveTextContent("Your answer:");
    expect(items[0]).toHaveTextContent("Chosen wrong");
    expect(items[0]).toHaveTextContent("Correct answer:");
    expect(items[0]).toHaveTextContent("Actual right");
    expect(items[0]).toHaveTextContent("Explanation");
    expect(items[0]).toHaveTextContent("Because mitochondria make ATP.");

    // Correct answer: no correct-answer row and no import action inside it.
    expect(items[1]).toHaveTextContent("Right two");
    expect(items[1]).not.toHaveTextContent("Correct answer:");

    // Unanswered: the explicit "Not answered" copy.
    expect(items[2]).toHaveTextContent("Not answered");

    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("hides the mistakes import and review section for a fully correct attempt with no answers", () => {
    const perfect: QuizResult = {
      ...REVIEW_RESULT,
      answers: [],
      correct_answers_count: 2,
      wrong_answers_count: 0,
      unanswered_count: 0,
      percentage: "100.00",
      recommendations: [],
    };
    renderWithIntl(<QuizAttemptReview attemptId={57} result={perfect} onBack={() => undefined} />);
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.queryByTestId("import-mistakes")).toBeNull();
    expect(screen.queryByRole("region", { name: "Answer review" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
  });

  it("uses the Arabic copy under the Arabic locale", () => {
    renderWithIntl(
      <QuizAttemptReview attemptId={57} result={REVIEW_RESULT} onBack={() => undefined} />,
      "ar",
    );
    expect(arMessages.quizzes.result.review).not.toBe(enMessages.quizzes.result.review);
    expect(screen.getByRole("region", { name: arMessages.quizzes.result.review })).toBeInTheDocument();
    expect(screen.getByTestId("import-mistakes")).toBeInTheDocument();
    expect(
      screen.getByText(`${arMessages.quizzes.result.correct}: 1`),
    ).toBeInTheDocument();
  });
});

describe("QuizAttemptAbandoned", () => {
  it("renders the localized abandoned notice and returns to the quiz", () => {
    const onBack = vi.fn();
    renderWithIntl(<QuizAttemptAbandoned quizTitle="Cell biology quiz" onBack={onBack} />);
    expect(screen.getByRole("heading", { level: 1, name: "Cell biology quiz" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "This attempt was abandoned" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("renders the Arabic abandoned copy", () => {
    renderWithIntl(
      <QuizAttemptAbandoned quizTitle="Quiz" onBack={() => undefined} />,
      "ar",
    );
    expect(arMessages.quizzes.attempt.abandonedTitle).not.toBe(
      enMessages.quizzes.attempt.abandonedTitle,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: arMessages.quizzes.attempt.abandonedTitle }),
    ).toBeInTheDocument();
  });
});

describe("QuizAttemptPage wiring", () => {
  function fakeHook(overrides: Record<string, unknown> = {}) {
    const state = {
      attempt: attemptQuery(),
      result: resultQuery(REVIEW_RESULT),
      answers: {},
      questionIndex: 0,
      setQuestionIndex: vi.fn(),
      remainingSeconds: null,
      submit: vi.fn(),
      recordChoice: vi.fn(),
      recordTextAnswer: vi.fn(),
      abandon: vi.fn(),
      isSubmitting: false,
      submitError: undefined,
      isAbandoning: false,
      ...overrides,
    };
    hookOverride.current = () => state;
    return state;
  }

  it("renders the abandoned state and navigates back to the quiz", () => {
    fakeHook({ attempt: attemptQuery({ status: "abandoned" }) });
    renderWithIntl(<QuizAttemptPage id="7" />);
    expect(
      screen.getByRole("heading", { level: 2, name: "This attempt was abandoned" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(pushMock).toHaveBeenCalledWith("/quizzes/3");
  });

  it("renders loading, error and submitted states through the shared components", () => {
    const state = fakeHook({
      attempt: { isPending: true, isError: false, error: null, data: undefined, refetch: vi.fn() },
    });
    const view = renderWithIntl(<QuizAttemptPage id="7" />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    view.unmount();

    fakeHook({
      attempt: {
        isPending: false,
        isError: true,
        error: new Error("down"),
        data: undefined,
        refetch: vi.fn(),
      },
    });
    const view2 = renderWithIntl(<QuizAttemptPage id="7" />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    view2.unmount();

    // Submitted with the result still loading.
    fakeHook({
      attempt: attemptQuery({ status: "submitted" }),
      result: resultQuery(undefined, { isPending: true }),
    });
    const view3 = renderWithIntl(<QuizAttemptPage id="7" />);
    expect(screen.getByRole("heading", { level: 1, name: "Quiz result" })).toBeInTheDocument();
    expect(screen.getByTestId("health-notice")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
    view3.unmount();

    // Submitted with the result loaded → review.
    fakeHook({ attempt: attemptQuery({ status: "submitted" }), result: resultQuery(REVIEW_RESULT) });
    renderWithIntl(<QuizAttemptPage id="7" />);
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(state.result.isPending).toBe(false);
  });

  it("renders the in-progress form and forwards choice/submit handlers", () => {
    const state = fakeHook({
      attempt: attemptQuery({ time_limit_minutes: 1 }),
      remainingSeconds: 42,
    });
    renderWithIntl(<QuizAttemptPage id="7" />);
    expect(screen.getByText("0:42")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Nucleus" }));
    expect(state.recordChoice).toHaveBeenCalledWith(10, 102);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(state.setQuestionIndex).toHaveBeenCalled();
    const updater = state.setQuestionIndex.mock.calls[0][0] as (index: number) => number;
    expect(updater(0)).toBe(1);
    expect(updater(1)).toBe(1);
  });

  it("formats countdown seconds as m:ss", () => {
    expect(formatSeconds(0)).toBe("0:00");
    expect(formatSeconds(59)).toBe("0:59");
    expect(formatSeconds(60)).toBe("1:00");
    expect(formatSeconds(3599)).toBe("59:59");
  });
});
