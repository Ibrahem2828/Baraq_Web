import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it, vi } from "vitest";
import { submitReceipt } from "@/features/wallet/api/walletApi";
import { SHAM_CASH_ACCOUNT } from "@/features/wallet/components/ShamCashTransfer";
import { TopUp } from "@/features/wallet/components/TopUp";
import type { Wallet } from "@/features/wallet/types";
import messages from "@/messages/ar.json";

vi.mock("@/features/wallet/api/walletApi", () => ({ submitReceipt: vi.fn() }));
afterEach(() => vi.unstubAllGlobals());

const packages = [1, 2, 3].map((n) => ({
  code: `p${n}`,
  name_ar: `باقة ${n}`,
  name_en: `Package ${n}`,
  amount: `${n}.00`,
  currency: "USD",
  tokens: n * 100,
  features_ar: [`ميزة ${n}`],
  features_en: [`Feature ${n}`],
  featured: n === 2,
  quote: String(n).repeat(64),
}));
const wallet: Wallet = {
  balance: 0, available: 0, reserved: 0, welcome: 0, claimed: true,
  instructions: "تعليمات التحويل",
  payment: { link: "", instructions: "تعليمات التحويل" },
  packages, entries: [], payments: [], more: false,
};

function renderTopUp(account: string) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="ar" timeZone="UTC" messages={messages}>
        <TopUp wallet={{ ...wallet, sham_cash_account: account }} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

it("shows the configured QR and sends the chosen package with the receipt and reference", async () => {
  class PreviewURL extends URL {
    static createObjectURL = () => "blob:wallet-receipt";
    static revokeObjectURL = () => undefined;
  }
  vi.stubGlobal("URL", PreviewURL);
  const { container } = renderTopUp(SHAM_CASH_ACCOUNT);
  fireEvent.click(screen.getByRole("radio", { name: /باقة 2/ }));
  expect(screen.getByRole("img", { name: messages.wallet.qrAlt })).toBeTruthy();
  expect(screen.getByText(/2\.00 USD/)).toBeTruthy();
  expect(screen.getByRole("link", { name: messages.wallet.downloadQr }))
    .toHaveAttribute("href", "/sham-cash-account.png");

  const send = screen.getByRole("button", { name: messages.wallet.send });
  expect(send).toBeDisabled();
  const receipt = new File(["mock"], "receipt.png", { type: "image/png" });
  const fileField = container.querySelector('input[type="file"]');
  if (!fileField) throw new Error("Missing receipt file field");
  fireEvent.change(fileField, { target: { files: [receipt] } });
  expect(send).toBeDisabled();
  fireEvent.change(screen.getByLabelText(messages.wallet.reference), { target: { value: "ABC123" } });
  fireEvent.click(send);
  expect(await screen.findByText(messages.wallet.sent)).toBeTruthy();
  expect(submitReceipt).toHaveBeenCalledWith({ quote: packages[1].quote, reference: "ABC123", receipt });
});

it("never shows the bundled QR when a different account is configured", () => {
  renderTopUp("another-account");
  fireEvent.click(screen.getByRole("radio", { name: /باقة 2/ }));
  expect(screen.getByText(wallet.instructions)).toBeTruthy();
  expect(screen.queryByRole("img", { name: messages.wallet.qrAlt })).toBeNull();
});
