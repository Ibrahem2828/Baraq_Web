import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import arMessages from "@/messages/ar.json";
import { LoadingScreen } from "@/components/feedback/LoadingScreen";

/**
 * Resolve against the real Arabic bundle rather than echoing the key back:
 * the defect this component replaced was Arabic hardcoded into
 * `loading.tsx`, so a test that passes on a missing key would miss the
 * whole point of the change.
 */
function lookup(namespace: string, key: string): string {
  const value = [...namespace.split("."), ...key.split(".")].reduce<unknown>(
    (node, part) => (node as Record<string, unknown>)?.[part],
    arMessages,
  );
  if (typeof value !== "string") {
    throw new Error(`missing message: ${namespace}.${key}`);
  }
  return value;
}

vi.mock("next-intl", () => ({
  useTranslations: (namespace: string) => (key: string) => lookup(namespace, key),
}));
vi.mock("next/image", () => ({
  // A bare <img> is the point here: the stub exists so the logo does not
  // drag next/image's runtime into a unit test.
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt }: { alt: string }) => <img alt={alt} />,
}));

const screenMessages = arMessages.common.loadingScreen;

describe("LoadingScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("takes its copy from the message bundle, not from the component", () => {
    render(<LoadingScreen scope="route" />);

    expect(screen.getByText(screenMessages.routeTitle)).toBeInTheDocument();
    expect(screen.getByText(screenMessages.routeDescription)).toBeInTheDocument();
    expect(screen.getByText(screenMessages.a11y)).toBeInTheDocument();
  });

  it("uses the section copy for the in-shell fallback", () => {
    render(<LoadingScreen scope="section" />);

    expect(screen.getByText(screenMessages.sectionTitle)).toBeInTheDocument();
    expect(screen.queryByText(screenMessages.routeTitle)).not.toBeInTheDocument();
  });

  it("offers no escape hatch while the wait is still ordinary", () => {
    render(<LoadingScreen scope="route" />);

    act(() => {
      vi.advanceTimersByTime(11_000);
    });

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(arMessages.common.loadingSlow)).not.toBeInTheDocument();
  });

  it("offers a way out once the wait stops looking ordinary", async () => {
    render(<LoadingScreen scope="route" />);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(12_000);
    });

    expect(screen.getByText(arMessages.common.loadingSlow)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: screenMessages.reload })).toBeInTheDocument();
  });

  it("announces the delay to a screen reader instead of changing silently", async () => {
    render(<LoadingScreen scope="route" />);
    const region = screen.getByRole("status");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(12_000);
    });

    expect(region).toHaveTextContent(arMessages.common.loadingSlow);
  });
});
