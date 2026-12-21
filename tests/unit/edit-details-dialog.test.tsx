import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EditDetailsDialog } from "@/components/ui/EditDetailsDialog";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

function setup(onSubmit = vi.fn()) {
  render(
    <EditDetailsDialog
      open
      onOpenChange={vi.fn()}
      heading="common.edit"
      initialTitle="خطة قديمة"
      initialDescription="وصف"
      onSubmit={onSubmit}
    />,
  );
  return onSubmit;
}

describe("EditDetailsDialog", () => {
  it("prefills and submits trimmed values", () => {
    const onSubmit = setup();
    fireEvent.change(screen.getByLabelText("common.titleField"), { target: { value: "  خطة جديدة " } });
    fireEvent.click(screen.getByRole("button", { name: "common.save" }));
    expect(onSubmit).toHaveBeenCalledWith({ title: "خطة جديدة", description: "وصف" });
  });

  it("blocks an empty title", () => {
    const onSubmit = setup();
    fireEvent.change(screen.getByLabelText("common.titleField"), { target: { value: "  " } });
    fireEvent.click(screen.getByRole("button", { name: "common.save" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("common.requiredField")).toBeInTheDocument();
  });
});
