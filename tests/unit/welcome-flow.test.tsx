import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { WelcomeFlow } from "@/features/onboarding/WelcomeFlow";

const push = vi.fn();
const replace = vi.fn();
vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => (key: string) => key,
}));
vi.mock("@/i18n/navigation", () => ({ useRouter: () => ({ push, replace }) }));
vi.mock("@/components/motion/useReducedMotion", () => ({ useReducedMotion: () => true }));

describe("WelcomeFlow", () => {
  it("walks the slides, then continues to profile setup", () => {
    render(<WelcomeFlow />);
    expect(screen.getByText("slides.plan.title")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "next" }));
    expect(screen.getByText("slides.sources.title")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "start" }));
    expect(push).toHaveBeenCalledWith("/onboarding/profile-setup");
  });

  it("lets the learner skip straight to the app", () => {
    render(<WelcomeFlow />);
    fireEvent.click(screen.getByRole("button", { name: "skip" }));
    expect(replace).toHaveBeenCalledWith("/");
  });
});
