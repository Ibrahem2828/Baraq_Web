import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ToastProvider } from "@/components/feedback/Toast";
import { ImportMistakesButton } from "@/features/mistakes/ImportMistakesButton";
import { ReviewSession } from "@/features/mistakes/ReviewSession";
import { ApiError } from "@/lib/api/errors";
import enMessages from "@/messages/en.json";
import type { MistakeEntry, ReviewQueueItem } from "@/types/domain";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const api = vi.hoisted(() => ({
  reviewMistake: vi.fn(),
  reviewFlashcard: vi.fn(),
  importFromAttempt: vi.fn(),
}));
vi.mock("@/features/mistakes/api/mistakesApi", async (original) => ({
  ...(await original<typeof import("@/features/mistakes/api/mistakesApi")>()),
  reviewMistake: api.reviewMistake,
  reviewFlashcard: api.reviewFlashcard,
  importFromAttempt: api.importFromAttempt,
}));

function mistake(id: number, extra: Partial<MistakeEntry> = {}): ReviewQueueItem {
  return {
    kind: "mistake",
    flashcard: null,
    mistake: {
      id,
      subject: null,
      subject_name: "Anatomy",
      topic: "Skin",
      question_text: `Question ${id}?`,
      student_answer_text: "Liver",
      correct_answer_text: `Answer ${id}`,
      explanation: "Because.",
      category: "forgot",
      status: "active",
      box: 2,
      next_review_at: "2026-12-24T00:00:00Z",
      review_count: 1,
      last_reviewed_at: null,
      mastered_at: null,
      created_at: "2026-12-20T00:00:00Z",
      ...extra,
    },
  };
}

const card: ReviewQueueItem = {
  kind: "flashcard",
  mistake: null,
  flashcard: {
    summary: 9,
    summary_title: "Cardio summary",
    flashcard_index: 1,
    card: { front: "Normal heart rate?", back: "60-100 bpm" },
    next_review_at: null,
  },
};

function renderApp(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <ToastProvider>{ui}</ToastProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  api.reviewMistake.mockReset().mockResolvedValue({});
  api.reviewFlashcard.mockReset().mockResolvedValue({});
  api.importFromAttempt.mockReset();
});

describe("ReviewSession", () => {
  it("shows one item at a time, hides the answer until revealed, and shows progress", () => {
    renderApp(<ReviewSession initialItems={[mistake(1), mistake(2)]} />);
    expect(screen.getByText("Question 1?")).toBeInTheDocument();
    expect(screen.queryByText("Answer 1")).toBeNull();
    expect(screen.getByText("1 of 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Forgot it/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show the answer" }));
    expect(screen.getByText("Answer 1")).toBeInTheDocument();
    expect(screen.getByText("Because.")).toBeInTheDocument();
    for (const label of [/Forgot it/, /Hard/, /Remembered/, /Easy/]) {
      expect(screen.getByRole("button", { name: label })).toBeEnabled();
    }
  });

  it("previews when the item comes back (box 2: good -> 7 days)", () => {
    renderApp(<ReviewSession initialItems={[mistake(1)]} />);
    fireEvent.click(screen.getByRole("button", { name: "Show the answer" }));
    expect(screen.getByRole("button", { name: /Forgot it/ })).toHaveTextContent("after 1 day");
    expect(screen.getByRole("button", { name: /Remembered/ })).toHaveTextContent("after 7 days");
  });

  it("sends the chosen result, advances, then shows the done state with a tally", async () => {
    renderApp(<ReviewSession initialItems={[mistake(1), card]} />);
    fireEvent.click(screen.getByRole("button", { name: "Show the answer" }));
    fireEvent.click(screen.getByRole("button", { name: /Remembered/ }));
    await waitFor(() => expect(screen.getByText("Normal heart rate?")).toBeInTheDocument());
    expect(api.reviewMistake).toHaveBeenCalledWith(1, "good");
    expect(screen.getByText("2 of 2")).toBeInTheDocument();
    expect(screen.getByText("Flashcard")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show the answer" }));
    expect(screen.getByText("60-100 bpm")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Forgot it/ }));
    await waitFor(() => expect(screen.getByText("All done for today")).toBeInTheDocument());
    expect(api.reviewFlashcard).toHaveBeenCalledWith({ summary: 9, flashcard_index: 1, result: "again" });
    expect(screen.getByText(/1 remembered, 1 to see again soon/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to the notebook/ })).toHaveAttribute("href", "/mistakes");
  });

  it("does not double-submit when a button is tapped twice quickly", async () => {
    let resolve!: (value: unknown) => void;
    api.reviewMistake.mockReturnValue(new Promise((done) => (resolve = done)));
    renderApp(<ReviewSession initialItems={[mistake(1), mistake(2)]} />);
    fireEvent.click(screen.getByRole("button", { name: "Show the answer" }));
    const good = screen.getByRole("button", { name: /Remembered/ });
    fireEvent.click(good);
    fireEvent.click(good);
    fireEvent.click(screen.getByRole("button", { name: /Easy/ }));
    await waitFor(() => expect(api.reviewMistake).toHaveBeenCalled());
    await new Promise((done) => setTimeout(done, 20));
    expect(api.reviewMistake).toHaveBeenCalledTimes(1);
    resolve({});
    await waitFor(() => expect(screen.getByText("Question 2?")).toBeInTheDocument());
  });

  it("treats a 409 (already mastered) as a skip, not an error", async () => {
    api.reviewMistake.mockRejectedValueOnce(
      new ApiError({ code: "CONFLICT", message: "x", status: 409 }),
    );
    renderApp(<ReviewSession initialItems={[mistake(1), mistake(2)]} />);
    fireEvent.click(screen.getByRole("button", { name: "Show the answer" }));
    fireEvent.click(screen.getByRole("button", { name: /Hard/ }));
    await waitFor(() => expect(screen.getByText("Question 2?")).toBeInTheDocument());
    expect(screen.getByText(/already mastered, so we skipped it/)).toBeInTheDocument();
    expect(screen.queryByText(/conflict/i)).toBeNull();
  });

  it("keeps the item and shows a localized error (no server text) when the review fails", async () => {
    api.reviewMistake.mockRejectedValueOnce(
      new ApiError({ code: "SERVER", message: "x", status: 500, requestId: "req-5" }),
    );
    renderApp(<ReviewSession initialItems={[mistake(1), mistake(2)]} />);
    fireEvent.click(screen.getByRole("button", { name: "Show the answer" }));
    fireEvent.click(screen.getByRole("button", { name: /Easy/ }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("something went wrong on our side"));
    expect(screen.getByRole("alert")).toHaveTextContent("req-5");
    expect(screen.getByText("Question 1?")).toBeInTheDocument();
    // and the student can try again
    api.reviewMistake.mockResolvedValueOnce({});
    fireEvent.click(screen.getByRole("button", { name: /Easy/ }));
    await waitFor(() => expect(screen.getByText("Question 2?")).toBeInTheDocument());
  });

  it("shows an empty state when nothing is due", () => {
    renderApp(<ReviewSession initialItems={[]} />);
    expect(screen.getByText("Nothing to review today")).toBeInTheDocument();
  });

  it("works on a snapshot: later changes to the queue do not reshuffle the session", () => {
    const { rerender } = renderApp(<ReviewSession initialItems={[mistake(1), mistake(2)]} />);
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <NextIntlClientProvider locale="en" messages={enMessages}>
          <ToastProvider>
            <ReviewSession initialItems={[]} />
          </ToastProvider>
        </NextIntlClientProvider>
      </QueryClientProvider>,
    );
    expect(screen.queryByText("Nothing to review today")).toBeNull();
  });
});

describe("ImportMistakesButton", () => {
  it("imports once even when clicked twice, then offers the notebook", async () => {
    let resolve!: (value: unknown) => void;
    api.importFromAttempt.mockReturnValue(new Promise((done) => (resolve = done)));
    renderApp(<ImportMistakesButton attemptId={42} />);
    const button = screen.getByRole("button", { name: "Add this quiz's mistakes to my notebook" });
    fireEvent.click(button);
    fireEvent.click(button);
    await waitFor(() => expect(api.importFromAttempt).toHaveBeenCalled());
    await new Promise((done) => setTimeout(done, 20));
    expect(api.importFromAttempt).toHaveBeenCalledTimes(1);
    expect(api.importFromAttempt.mock.calls[0][0]).toBe(42);
    resolve([{ id: 1 }, { id: 2 }]);
    await waitFor(() => expect(screen.getAllByText("2 mistakes added to your notebook").length).toBeGreaterThan(0));
    expect(screen.getByRole("link", { name: "Open notebook" })).toHaveAttribute("href", "/mistakes");
    expect(screen.queryByRole("button", { name: /Add this quiz/ })).toBeNull();
  });

  it("says so when everything was already there", async () => {
    api.importFromAttempt.mockResolvedValue([]);
    renderApp(<ImportMistakesButton attemptId={1} />);
    fireEvent.click(screen.getByRole("button", { name: /Add this quiz/ }));
    await waitFor(() =>
      expect(screen.getAllByText("These mistakes are already in your notebook").length).toBeGreaterThan(0),
    );
  });

  it("shows a mapped message when it fails, never the server's validation text", async () => {
    api.importFromAttempt.mockRejectedValue(
      new ApiError({ code: "VALIDATION", message: "x", status: 400, fieldErrors: { attempt: ["Attempt not found."] } }),
    );
    renderApp(<ImportMistakesButton attemptId={1} />);
    fireEvent.click(screen.getByRole("button", { name: /Add this quiz/ }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("check the information"));
    expect(screen.getByRole("alert")).not.toHaveTextContent("Attempt not found");
    expect(screen.getByRole("button", { name: /Add this quiz/ })).toBeEnabled();
  });
});
