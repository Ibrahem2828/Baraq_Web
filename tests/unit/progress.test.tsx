import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ar from "@/messages/ar.json";

vi.mock("next-intl", () => ({
  useTranslations: (namespace?: string) => (key: string) => {
    let node: unknown = ar;
    const path = namespace ? `${namespace}.${key}` : key;
    for (const part of path.split(".")) {
      node = node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined;
    }
    return typeof node === "string" ? node : path;
  },
}));

import { Progress } from "@/components/ui/Progress";

describe("Progress", () => {
  it("names the progress bar from its visible label", () => {
    render(<Progress value={30} label="التقدم" />);
    const bar = screen.getByRole("progressbar", { name: "التقدم" });
    expect(bar).toHaveAttribute("aria-valuenow", "30");
  });

  it("falls back to the localized generic label when no label is given", () => {
    render(<Progress value={50} />);
    expect(screen.getByRole("progressbar", { name: "نسبة التقدم" })).toBeInTheDocument();
  });

  it("accepts an explicit accessible label overriding the visible one", () => {
    render(<Progress value={10} label="3 من 5" ariaLabel="تقدم الاختبار" />);
    expect(screen.getByRole("progressbar", { name: "تقدم الاختبار" })).toBeInTheDocument();
  });
});
