import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CharacterMessage, LearnerMessage } from "@/features/characters/conversation/ConversationMessages";
import { CHARACTERS } from "@/config/characters";
import type { AIJob } from "@/types/domain";

vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => Object.assign((key: string) => key, { has: () => true }),
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("@/features/ai-jobs/hooks/useAIJob", () => ({
  useCancelAIJob: () => ({ mutate: vi.fn(), isPending: false }),
  useAIJobFeedback: () => ({ data: null, isLoading: false, isError: false }),
  useSubmitAIJobFeedback: () => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isSuccess: false,
    isError: false,
  }),
}));

function job(overrides: Partial<AIJob> = {}): AIJob {
  return {
    public_id: "j1",
    character: "kholasa",
    task_type: "kholasa_generate_summary",
    status: "processing",
    progress_stage: "generating",
    source: 1,
    collection: null,
    subject: null,
    project: "p1",
    result_type: null,
    result_id: null,
    error_code: null,
    error_message: null,
    submitted_at: null,
    created_at: "2026-12-21T10:00:00Z",
    updated_at: "2026-12-21T10:00:00Z",
    completed_at: null,
    ...overrides,
  };
}

const kholasa = CHARACTERS.kholasa;

describe("conversation messages", () => {
  it("shows the live stage and a cancel action while working", () => {
    render(<CharacterMessage job={job()} character={kholasa} />);
    expect(screen.getByText("aiJobs.stage.kholasa.generating")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "common.cancel" })).toBeInTheDocument();
  });

  it("links to the result once completed", () => {
    render(
      <CharacterMessage
        job={job({ status: "completed", progress_stage: "completed", result_type: "summary", result_id: 7 })}
        character={kholasa}
      />,
    );
    expect(screen.getByRole("link", { name: /aiJobs.openResult/ })).toHaveAttribute("href", "/summaries/7");
    expect(screen.queryByRole("button", { name: "common.cancel" })).toBeNull();
  });

  it("explains a failure without offering cancel", () => {
    render(<CharacterMessage job={job({ status: "failed", error_message: "boom" })} character={kholasa} />);
    expect(screen.getByText(/boom|errors\./)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "common.cancel" })).toBeNull();
  });

  it("prefers the learner's own words over the generic action label", () => {
    render(<LearnerMessage job={job({ input_payload: { instructions: "ركّز على الوحدة الثانية" } })} />);
    expect(screen.getByText("ركّز على الوحدة الثانية")).toBeInTheDocument();
  });

  it("falls back to the action label when no instructions were given", () => {
    render(<LearnerMessage job={job()} />);
    expect(screen.getByText("conversation.request.kholasa_generate_summary")).toBeInTheDocument();
  });
});
