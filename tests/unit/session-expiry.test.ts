import { afterEach, describe, expect, it, vi } from "vitest";
import {
  redirectToLoginOnce,
  resetSessionExpiryGuard,
  sessionExpiryTarget,
} from "@/lib/api/session-expiry";
import { shouldRetryQuery } from "@/lib/query/query-client";
import { ApiError } from "@/lib/api/errors";

afterEach(() => resetSessionExpiryGuard());

describe("sessionExpiryTarget", () => {
  it("sends an expired session to the same locale's login with a safe return path", () => {
    expect(sessionExpiryTarget("/ar/mistakes").href).toBe("/ar/login?next=%2Far%2Fmistakes");
    expect(sessionExpiryTarget("/en/library/12").href).toBe("/en/login?next=%2Fen%2Flibrary%2F12");
  });

  it("never redirects from an auth page (a wrong password is a 401 too)", () => {
    for (const path of [
      "/ar/login",
      "/en/register",
      "/en/forgot-password",
      "/en/reset-password",
      "/ar/verify-email",
    ]) {
      expect(sessionExpiryTarget(path).href).toBeNull();
    }
  });

  it("falls back to the locale home for an unsafe or absurd path", () => {
    expect(sessionExpiryTarget("//evil.example/x").href).toBe("/ar/login?next=%2Far");
    expect(sessionExpiryTarget(`/en/${"a".repeat(300)}`).href).toBe("/en/login?next=%2Fen");
  });

  it("does not take a query string (it could carry personal data)", () => {
    expect(sessionExpiryTarget("/en/mistakes").href).not.toContain("?next=%2Fen%2Fmistakes%3F");
  });
});

describe("redirectToLoginOnce", () => {
  it("navigates at most once per page load, so concurrent 401s cannot loop", () => {
    const navigate = vi.fn();
    expect(redirectToLoginOnce("/ar/mistakes", navigate)).toBe(true);
    expect(redirectToLoginOnce("/ar/mistakes", navigate)).toBe(false);
    expect(redirectToLoginOnce("/ar/quizzes", navigate)).toBe(false);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it("does nothing on an auth page and keeps the guard unspent", () => {
    const navigate = vi.fn();
    expect(redirectToLoginOnce("/ar/login", navigate)).toBe(false);
    expect(navigate).not.toHaveBeenCalled();
    expect(redirectToLoginOnce("/ar/mistakes", navigate)).toBe(true);
  });
});

describe("query retry policy", () => {
  const error = (code: ConstructorParameters<typeof ApiError>[0]["code"]) =>
    new ApiError({ code, message: "x" });

  it("never retries what a second attempt cannot fix", () => {
    for (const code of [
      "UNAUTHORIZED",
      "FORBIDDEN",
      "NOT_FOUND",
      "VALIDATION",
      "CONFLICT",
      "RATE_LIMIT",
      "SUBSCRIPTION_LIMIT",
      "TIMEOUT",
    ] as const) {
      expect(shouldRetryQuery(0, error(code))).toBe(false);
    }
  });

  it("retries a transient failure once", () => {
    expect(shouldRetryQuery(0, error("NETWORK"))).toBe(true);
    expect(shouldRetryQuery(0, error("SERVER"))).toBe(true);
    expect(shouldRetryQuery(1, error("SERVER"))).toBe(false);
    expect(shouldRetryQuery(0, new Error("boom"))).toBe(true);
  });
});
