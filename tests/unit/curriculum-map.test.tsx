import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CurriculumMap } from "@/features/catalog/components/CurriculumMap";

const state = vi.hoisted(() => ({
  profile: {} as Record<string, unknown>,
  curriculum: {} as Record<string, unknown>,
}));

vi.mock("next-intl", () => ({
  useLocale: () => "ar",
  useTranslations: () => {
    const translate = (key: string, values?: Record<string, string | number>) =>
      values ? `${key}:${JSON.stringify(values)}` : key;
    return Object.assign(translate, { has: () => true });
  },
}));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/motion/FadeIn", () => ({
  FadeIn: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/features/students/hooks/useStudentProfile", () => ({
  useStudentProfile: () => state.profile,
}));
vi.mock("@/features/catalog/hooks/useCatalog", () => ({
  useCurriculum: () => state.curriculum,
}));

const subjects = [
  {
    id: 1,
    slug: "medicine-anatomy",
    name_ar: "التشريح العام",
    name_en: "Anatomy",
    aliases: ["التشريح"],
    level: 1,
    order: 1,
    prerequisite_ids: [],
    description_ar: "وصف التشريح",
    description_en: "",
    resources_count: 2,
    summaries_count: 0,
  },
  {
    id: 2,
    slug: "medicine-physiology",
    name_ar: "الفيزيولوجيا",
    name_en: "Physiology",
    aliases: ["فسيولوجيا"],
    level: 2,
    order: 1,
    prerequisite_ids: [1],
    description_ar: "وصف الفيزيولوجيا",
    description_en: "",
    resources_count: 1,
    summaries_count: 3,
  },
];

beforeEach(() => {
  state.profile = { data: { faculty: "medicine", student_category: "medicine" }, isPending: false, isError: false };
  state.curriculum = {
    isPending: false,
    isError: false,
    data: {
      track: "medicine",
      track_name_ar: "طب بشري",
      track_name_en: "Medicine",
      subjects,
    },
  };
});

describe("CurriculumMap", () => {
  it("draws the live map with years and prerequisite links, and filters in place", () => {
    render(<CurriculumMap />);
    expect(screen.getByRole("heading", { name: "التشريح العام" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "الفيزيولوجيا" })).toBeInTheDocument();
    // The prerequisite of Physiology links to Anatomy on the same map.
    const links = screen.getAllByRole("link", { name: "التشريح العام" });
    expect(links.some((link) => link.getAttribute("href") === "/curriculum/1")).toBe(true);
    expect(
      screen
        .getAllByRole("link", { name: "curriculum.openSubject" })
        .map((link) => link.getAttribute("href")),
    ).toEqual(expect.arrayContaining(["/curriculum/1", "/curriculum/2"]));

    fireEvent.change(screen.getByLabelText("curriculum.searchLabel"), {
      target: { value: "فسيولوجيا" },
    });
    expect(
      screen.queryByRole("heading", { name: "التشريح العام" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "الفيزيولوجيا" })).toBeInTheDocument();
  });

  it("shows no curriculum content to an 'other' account", () => {
    state.profile = { data: { faculty: "", student_category: "other" }, isPending: false, isError: false };
    render(<CurriculumMap />);
    expect(screen.getByText("curriculum.lockedTitle")).toBeInTheDocument();
    expect(screen.queryByText("الفيزيولوجيا")).not.toBeInTheDocument();
  });
});
