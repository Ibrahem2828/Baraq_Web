import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HealthNotice } from "@/features/health/HealthNotice";

let profile: { data?: { faculty: string } } = {};
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/features/students/hooks/useStudentProfile", () => ({
  useStudentProfile: () => profile,
}));

describe("HealthNotice", () => {
  it("renders for a student with a health faculty", () => {
    profile = { data: { faculty: "medicine" } };
    render(<HealthNotice />);
    expect(screen.getByRole("note")).toBeInTheDocument();
    expect(screen.getByText("body")).toBeInTheDocument();
  });
  it("renders nothing for a school student", () => {
    profile = { data: { faculty: "" } };
    const { container } = render(<HealthNotice />);
    expect(container).toBeEmptyDOMElement();
  });
  it("renders nothing while the profile is loading", () => {
    profile = {};
    const { container } = render(<HealthNotice />);
    expect(container).toBeEmptyDOMElement();
  });
});
