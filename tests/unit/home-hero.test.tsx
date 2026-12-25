import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { HomeHero } from "@/features/home/HomeHero";
import { CHARACTER_LIST } from "@/config/characters";

vi.mock("next-intl", () => ({
  useLocale: () => "en",
  useTranslations: () => (key: string) => (key === "home.greeting" ? "Welcome" : key),
}));

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/brand/CharacterAvatar", () => ({
  CharacterAvatar: ({ className }: { className?: string }) => (
    <span data-testid="character-avatar" className={className} />
  ),
}));

/**
 * Layout regression guard for 430px-wide phones.
 *
 * `flex-1 min-w-0` on the greeting column (flex-basis 0, no minimum) let the
 * hero "fit" the greeting and the five-avatar strip on one row at widths
 * between ~412px and ~800px, squeezing the greeting to a ~36px sliver: the
 * date stacked into three lines and "Welcome" ran underneath the avatars.
 * jsdom has no layout engine, so this pins the classes that carry the fix:
 * stack below `sm`, keep an 18rem floor beside the strip, and shrink the
 * avatars under 360px so the 320px phone does not clip the last one.
 */
describe("HomeHero", () => {
  it("gives the greeting column a real minimum width instead of flex-basis 0 alone", () => {
    const { container } = render(<HomeHero name="Moath" />);
    const section = container.querySelector("section")!;
    expect(section.className).toContain("flex-col");
    expect(section.className).toContain("sm:flex-row");
    expect(section.className).toContain("sm:flex-wrap");

    const column = section.firstElementChild as HTMLElement;
    expect(column.className).toContain("min-w-0");
    expect(column.className).toContain("sm:min-w-[18rem]");
    expect(column.className).toContain("sm:flex-1");
  });

  it("renders the greeting, the date slot and every character shortcut", () => {
    render(<HomeHero name="Moath" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Welcome, Moath");
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(CHARACTER_LIST.length);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      CHARACTER_LIST.map((character) => `/characters/${character.key}`),
    );
    // Names come from the message catalogue (`characters.<key>.name`), so the
    // English page labels the shortcuts Khota/Fahes/... instead of Arabic.
    expect(links.map((link) => link.getAttribute("aria-label"))).toEqual(
      CHARACTER_LIST.map((character) => `characters.${character.key}.name`),
    );
  });

  it("keeps the avatar strip fitting a 320px phone and the brand size from 360px up", () => {
    render(<HomeHero />);
    const list = screen.getByRole("list");
    expect(list.className).toContain("gap-2");
    expect(list.className).toContain("min-[360px]:gap-2.5");
    for (const avatar of screen.getAllByTestId("character-avatar")) {
      expect(avatar.className).toContain("max-[360px]:size-10");
      expect(avatar.className).toContain("sm:size-16");
    }
  });
});
