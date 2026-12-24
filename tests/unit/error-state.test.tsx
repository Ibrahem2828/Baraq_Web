import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ar from "@/messages/ar.json";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => {
    let node: unknown = ar;
    for (const part of key.split(".")) {
      node = node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined;
    }
    return typeof node === "string" ? node : key;
  },
}));

import { ErrorState } from "@/components/feedback/ErrorState";

describe("ErrorState", () => {
  it("localizes the default retry label", () => {
    const onRetry = vi.fn();
    render(<ErrorState title="خطأ" onRetry={onRetry} />);

    expect(screen.getByRole("heading", { level: 2, name: "خطأ" })).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "إعادة المحاولة" });
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("keeps an explicit retry label unchanged", () => {
    render(<ErrorState title="خطأ" onRetry={() => {}} retryLabel="حاول مجددًا" />);
    expect(screen.getByRole("button", { name: "حاول مجددًا" })).toBeInTheDocument();
  });
});
