import { describe, expect, it } from "vitest";
import { isNavActive } from "@/lib/routing/nav-active";

describe("isNavActive", () => {
  it("matches the exact route", () => {
    expect(isNavActive("/quizzes", "/quizzes")).toBe(true);
    expect(isNavActive("/", "/")).toBe(true);
  });

  it("stays active on nested routes below a non-root href", () => {
    expect(isNavActive("/quizzes/42", "/quizzes")).toBe(true);
    expect(isNavActive("/quizzes/attempts/7", "/quizzes")).toBe(true);
    expect(isNavActive("/library/collections/7", "/library")).toBe(true);
    expect(isNavActive("/settings/profile", "/settings")).toBe(true);
  });

  it("does not keep the home item active on other routes", () => {
    expect(isNavActive("/quizzes", "/")).toBe(false);
    expect(isNavActive("/library", "/")).toBe(false);
  });

  it("is false for unrelated routes", () => {
    expect(isNavActive("/library", "/quizzes")).toBe(false);
    expect(isNavActive("/", "/quizzes")).toBe(false);
    expect(isNavActive("/quizze", "/quizzes")).toBe(false);
  });

  it("keeps the existing startsWith prefix semantics for non-root hrefs", () => {
    expect(isNavActive("/quizzes-archive", "/quizzes")).toBe(true);
  });
});
