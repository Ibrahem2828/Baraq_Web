import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import arMessages from "@/messages/ar.json";
import { LoadingState } from "@/components/feedback/LoadingState";
import { getQueryClient } from "@/lib/query/query-client";
import { ApiError } from "@/lib/api/errors";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) =>
    key
      .split(".")
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown>)?.[part],
        arMessages,
      ) as string,
}));

const SLOW_NOTICE = arMessages.common.loadingSlow;

describe("LoadingState tells the reader when a wait stops being normal", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("stays quiet for an ordinary wait", () => {
    render(<LoadingState />);

    act(() => {
      vi.advanceTimersByTime(11_000);
    });

    expect(screen.queryByText(SLOW_NOTICE)).not.toBeInTheDocument();
  });

  it("speaks up once the wait is long enough to look broken", async () => {
    render(<LoadingState />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(12_000);
    });

    // Inside the existing role=status region, so it is announced rather
    // than appearing silently for a screen-reader user.
    expect(screen.getByRole("status")).toHaveTextContent(SLOW_NOTICE);
  });
});

describe("query retry policy", () => {
  const retry = getQueryClient().getDefaultOptions().queries?.retry;
  const shouldRetry = (error: unknown) =>
    typeof retry === "function" ? retry(0, error as Error) : retry;

  it("does not spend a second 20s timeout on a request that already timed out", () => {
    expect(shouldRetry(new ApiError({ code: "TIMEOUT", message: "Request timed out" }))).toBe(
      false,
    );
  });

  it("still retries a connection that failed fast", () => {
    expect(shouldRetry(new ApiError({ code: "NETWORK", message: "Network error" }))).toBe(true);
  });

  it("does not retry a settled answer", () => {
    expect(shouldRetry(new ApiError({ code: "UNAUTHORIZED", message: "Unauthorized" }))).toBe(
      false,
    );
    expect(shouldRetry(new ApiError({ code: "VALIDATION", message: "Invalid" }))).toBe(false);
  });
});
