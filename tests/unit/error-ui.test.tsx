import { act, fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiErrorState } from "@/components/feedback/ApiErrorState";
import { ApiErrorText } from "@/components/feedback/ApiErrorText";
import { ErrorState } from "@/components/feedback/ErrorState";
import { RouteError } from "@/components/feedback/RouteError";
import { ApiError, fromErrorEnvelope } from "@/lib/api/errors";
import enMessages from "@/messages/en.json";
import arMessages from "@/messages/ar.json";
import AppSectionError from "@/app/[locale]/(app)/error";
import AuthSectionError from "@/app/[locale]/(auth)/error";
import LocaleError from "@/app/[locale]/error";
import GlobalError from "@/app/global-error";

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const LEAK = 'IntegrityError: duplicate key at D:\\app\\views.py line 12 SELECT * FROM users';

function renderEn(ui: ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={enMessages}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function apiError(status: number, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  return fromErrorEnvelope({ success: false, message: LEAK, ...extra } as never, status, new Headers(headers));
}

describe("ErrorState", () => {
  it("renders an alert with the title, optional description and a retry", () => {
    const onRetry = vi.fn();
    renderEn(<ErrorState title="Oops" description="Try later" retryLabel="Again" onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Try later")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("disables retry when told to, and shows an LTR reference", () => {
    renderEn(
      <ErrorState title="Oops" onRetry={() => undefined} retryDisabled reference="web-1" referenceLabel="Ref:" />,
    );
    expect(screen.getByRole("button", { name: "Retry" })).toBeDisabled();
    expect(screen.getByText("web-1")).toHaveAttribute("dir", "ltr");
  });
});

describe("ApiErrorState", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it.each([
    ["network", new ApiError({ code: "NETWORK", message: "x" }), "Couldn't reach the server"],
    ["timeout", new ApiError({ code: "TIMEOUT", message: "x" }), "took too long"],
    ["server", apiError(500, { request_id: "req-77" }), "something went wrong on our side"],
  ])("%s: apology and a working retry", (_label, error, text) => {
    const onRetry = vi.fn();
    renderEn(<ApiErrorState error={error} onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent(text);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("5xx shows the request id to quote, in a selectable LTR element", () => {
    renderEn(<ApiErrorState error={apiError(503, { request_id: "req-77" })} onRetry={() => undefined} />);
    expect(screen.getByText("req-77")).toHaveAttribute("dir", "ltr");
    expect(screen.getByRole("alert")).toHaveTextContent("Reference:");
  });

  it("403 and 404: the message, no retry", () => {
    for (const [status, text] of [
      [403, "don't have access"],
      [404, "was not found"],
    ] as const) {
      const { unmount } = renderEn(<ApiErrorState error={apiError(status)} onRetry={() => undefined} />);
      expect(screen.getByRole("alert")).toHaveTextContent(text);
      expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
      unmount();
    }
  });

  it("401: offers to sign in instead of retrying", () => {
    renderEn(<ApiErrorState error={apiError(401)} onRetry={() => undefined} />);
    expect(screen.getByRole("alert")).toHaveTextContent("session has expired");
    expect(screen.getByRole("button", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
  });

  it("429: shows the wait and keeps retry disabled until it elapses", () => {
    renderEn(<ApiErrorState error={apiError(429, {}, { "retry-after": "3" })} onRetry={() => undefined} />);
    expect(screen.getByRole("alert")).toHaveTextContent("try again in 3 s");
    expect(screen.getByRole("button", { name: "Retry" })).toBeDisabled();
    act(() => void vi.advanceTimersByTime(1000));
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.getByRole("alert")).toHaveTextContent("try again in 1 s");
    expect(screen.getByRole("button", { name: "Retry" })).toBeDisabled();
    act(() => void vi.advanceTimersByTime(1000));
    expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
    expect(screen.getByRole("alert")).not.toHaveTextContent("try again in");
  });

  it("uses a page-specific title and keeps the status message as the description", () => {
    renderEn(<ApiErrorState title="We couldn't load your notebook" error={apiError(404)} />);
    expect(screen.getByRole("heading", { name: "We couldn't load your notebook" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("was not found");
  });

  it("never renders server text or a thrown exception message, in either language", () => {
    for (const thrown of [apiError(500), apiError(422, { errors: { detail: LEAK } }), new Error(LEAK), LEAK]) {
      const { container, unmount } = renderEn(<ApiErrorState error={thrown} onRetry={() => undefined} />);
      expect(container.textContent).not.toContain("IntegrityError");
      expect(container.textContent).not.toContain("views.py");
      expect(container.textContent).not.toContain("SELECT");
      unmount();
    }
    const { container } = render(
      <NextIntlClientProvider locale="ar" messages={arMessages}>
        <ApiErrorState error={apiError(500, { request_id: "req-1" })} onRetry={() => undefined} />
      </NextIntlClientProvider>,
    );
    expect(container.textContent).not.toContain("IntegrityError");
    expect(container.textContent).toContain("عذرًا");
  });
});

describe("ApiErrorText", () => {
  it("shows the mapped message inline, never server text", () => {
    const { container } = renderEn(<ApiErrorText error={apiError(422, { errors: { question_text: [LEAK] } })} />);
    expect(screen.getByRole("alert")).toHaveTextContent("check the information");
    expect(container.textContent).not.toContain("IntegrityError");
  });
});

describe("route and global error boundaries", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  const boom = Object.assign(new Error(LEAK), { digest: "d1g3st" });

  it("RouteError: apology, reference (digest), retry resets, way home; no exception text", () => {
    const reset = vi.fn();
    const { container } = renderEn(<RouteError error={boom} reset={reset} />);
    expect(screen.getByRole("heading", { name: "Sorry, something went wrong" })).toBeInTheDocument();
    expect(screen.getByText("d1g3st")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Home/ })).toHaveAttribute("href", "/");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(reset).toHaveBeenCalledOnce();
    expect(container.textContent).not.toContain("IntegrityError");
    expect(container.textContent).not.toContain("views.py");
  });

  it("RouteError drops a digest that is not a plain token", () => {
    const hostile = Object.assign(new Error("x"), { digest: "<script>alert(1)</script>" });
    const { container } = renderEn(<RouteError error={hostile} reset={() => undefined} />);
    expect(container.textContent).not.toContain("script");
  });

  it("RouteError routes a thrown ApiError through the status mapper", () => {
    renderEn(<RouteError error={apiError(403) as never} reset={() => undefined} />);
    expect(screen.getByRole("alert")).toHaveTextContent("don't have access");
  });

  it("the locale, (app) and (auth) route groups all have boundaries that use the shared error UI", () => {
    for (const Boundary of [AppSectionError, AuthSectionError, LocaleError]) {
      const { container, unmount } = renderEn(<Boundary error={boom} reset={() => undefined} />);
      expect(screen.getByRole("alert")).toBeInTheDocument();
      expect(container.textContent).not.toContain("IntegrityError");
      unmount();
    }
  });

  it("logs the boundary error redacted (no email or token in the console)", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const leaky = Object.assign(new Error("failed for med.student@example.com token=abc123"), { digest: "dg" });
    renderEn(<RouteError error={leaky} reset={() => undefined} />);
    const written = JSON.stringify(spy.mock.calls);
    expect(written).not.toContain("med.student");
    expect(written).not.toContain("abc123");
  });

  it("GlobalError: bilingual, shows only the digest, never the message or stack", () => {
    const reset = vi.fn();
    const { container } = render(<GlobalError error={boom} reset={reset} />, {
      container: document.documentElement,
    });
    expect(container.textContent).toContain("عذراً، حدث خطأ ما");
    expect(container.textContent).toContain("Sorry, something went wrong");
    expect(container.textContent).toContain("d1g3st");
    expect(container.textContent).not.toContain("IntegrityError");
    expect(container.textContent).not.toContain("views.py");
    fireEvent.click(screen.getByRole("button", { name: /Try again/ }));
    expect(reset).toHaveBeenCalledOnce();
  });
});
