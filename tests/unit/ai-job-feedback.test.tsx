import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ar from "@/messages/ar.json";

// Resolve real Arabic strings from the shipped messages, with {placeholder} interpolation.
vi.mock("next-intl", () => ({
  useTranslations: (namespace?: string) => (key: string, values?: Record<string, unknown>) => {
    const path = `${namespace ? `${namespace}.` : ""}${key}`;
    let node: unknown = ar;
    for (const part of path.split(".")) {
      node = node && typeof node === "object" ? (node as Record<string, unknown>)[part] : undefined;
    }
    if (typeof node !== "string") return path;
    return node.replace(/\{(\w+)\}/g, (_, name: string) => String(values?.[name] ?? ""));
  },
}));

const feedbackState: { current: { data: unknown; isLoading: boolean; isError: boolean } } = {
  current: { data: null, isLoading: false, isError: false },
};
const mutate = vi.fn();
const reset = vi.fn();
const submitState: {
  current: { mutate: typeof mutate; reset: typeof reset; isPending: boolean; isError: boolean };
} = {
  current: { mutate, reset, isPending: false, isError: false },
};

vi.mock("@/features/ai-jobs/hooks/useAIJob", () => ({
  useAIJobFeedback: () => feedbackState.current,
  useSubmitAIJobFeedback: () => submitState.current,
}));

import { AIJobFeedback } from "@/features/ai-jobs/components/AIJobFeedback";

const PUBLIC_ID = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  feedbackState.current = { data: null, isLoading: false, isError: false };
  mutate.mockReset();
  reset.mockReset();
  submitState.current = { mutate, reset, isPending: false, isError: false };
});

describe("AIJobFeedback", () => {
  it("asks for reasons only after a low rating and submits the mapped payload", () => {
    render(<AIJobFeedback publicId={PUBLIC_ID} kind="summary" />);

    expect(screen.getByRole("heading", { name: "ما رأيك بهذا الملخّص؟" })).toBeInTheDocument();
    expect(screen.getByRole("radiogroup", { name: /تقييم النتيجة/ })).toBeInTheDocument();
    // Nothing chosen yet: sending is disabled and the hint is shown.
    const choose = screen.getByRole("button", { name: "اختر عدد النجوم" });
    expect(choose).toBeDisabled();
    expect(screen.queryByText(/ما الذي يمكن تحسينه/)).toBeNull();

    fireEvent.click(screen.getByRole("radio", { name: "ضعيف، 2 من 5" }));
    expect(screen.getByRole("radio", { name: "ضعيف، 2 من 5" })).toBeChecked();
    expect(screen.getByText(/ما الذي يمكن تحسينه/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "فيه معلومات غير دقيقة" }));
    fireEvent.click(screen.getByRole("button", { name: "طويل جداً" }));
    expect(screen.getByRole("button", { name: "فيه معلومات غير دقيقة" })).toHaveAttribute("aria-pressed", "true");

    fireEvent.change(screen.getByLabelText("أخبرنا بالمزيد (اختياري)"), {
      target: { value: "  اختصر المثال الثاني  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "إرسال التقييم" }));

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0][0]).toEqual({
      rating: 2,
      is_helpful: false,
      feedback_type: "incorrect",
      reason_codes: ["incorrect", "too_long"],
      comment: "اختصر المثال الثاني",
    });
  });

  it("a positive rating skips the improvement reasons and sends a helpful general rating", () => {
    render(<AIJobFeedback publicId={PUBLIC_ID} kind="plan" />);

    fireEvent.click(screen.getByRole("radio", { name: "ضعيف، 2 من 5" }));
    expect(screen.getByText(/ما الذي يمكن تحسينه/)).toBeInTheDocument();
    // Raising the rating to 5 removes the reasons and asks what was good instead.
    fireEvent.click(screen.getByRole("radio", { name: "ممتاز، 5 من 5" }));
    expect(screen.queryByText(/ما الذي يمكن تحسينه/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "إرسال التقييم" }));

    expect(mutate.mock.calls[0][0]).toEqual({
      rating: 5,
      is_helpful: true,
      feedback_type: "general",
      reason_codes: [],
    });
  });

  it("shows the saved rating first and lets the student edit and resend it", () => {
    feedbackState.current = {
      data: {
        id: 1,
        rating: 2,
        is_helpful: false,
        feedback_type: "not_grounded",
        reason_codes: ["not_grounded"],
        comment: "راجع الصفحة 4",
        created_at: "2026-12-23T00:00:00Z",
        updated_at: "2026-12-23T00:00:00Z",
      },
      isLoading: false,
      isError: false,
    };
    render(<AIJobFeedback publicId={PUBLIC_ID} kind="summary" />);

    expect(screen.getByRole("status")).toHaveTextContent("شكرًا لتقييمك");
    expect(screen.queryByRole("radiogroup")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "تعديل التقييم" }));
    expect(screen.getByRole("radio", { name: "ضعيف، 2 من 5" })).toBeChecked();
    expect(screen.getByLabelText("أخبرنا بالمزيد (اختياري)")).toHaveValue("راجع الصفحة 4");

    fireEvent.click(screen.getByRole("radio", { name: "جيد جداً، 4 من 5" }));
    fireEvent.change(screen.getByLabelText("ما الذي أعجبك؟ (اختياري)"), {
      target: { value: "أفضل بعد المراجعة" },
    });
    fireEvent.click(screen.getByRole("button", { name: "إرسال التقييم" }));

    expect(mutate.mock.calls[0][0]).toEqual({
      rating: 4,
      is_helpful: true,
      feedback_type: "general",
      reason_codes: [],
      comment: "أفضل بعد المراجعة",
    });
  });

  it("dismiss hides the card and an error is announced", () => {
    submitState.current = { mutate, reset, isPending: false, isError: true };
    render(<AIJobFeedback publicId={PUBLIC_ID} kind="quiz" />);

    expect(screen.getByRole("heading", { name: "ما رأيك بهذا الاختبار؟" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("تعذّر إرسال تقييمك");
    fireEvent.click(screen.getByRole("button", { name: "إخفاء طلب التقييم" }));
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });
});
