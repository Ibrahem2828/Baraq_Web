import { describe, expect, it } from "vitest";
import {
  checkedWallet,
  currencyLabel,
  isPaymentLink,
  isValidReference,
  receiptProblem,
} from "@/features/wallet/validate";
import type { Wallet } from "@/features/wallet/types";

const quote = "a".repeat(64);
const base: Wallet = {
  balance: 120,
  available: 100,
  reserved: 20,
  welcome: 50,
  claimed: true,
  instructions: "حوّل إلى الحساب",
  payment: { link: "https://pay.example.test/a", instructions: "حوّل إلى الحساب" },
  packages: [1, 2, 3].map((n) => ({
    code: `p${n}`,
    name_ar: `باقة ${n}`,
    name_en: `Pack ${n}`,
    amount: `${n}.00`,
    currency: "SYP",
    tokens: n * 100,
    features_ar: [],
    features_en: [],
    featured: n === 2,
    quote: String(n).repeat(64),
  })),
  payments: [],
  more: false,
  entries: [{ id: 1, kind: "cash", delta: 100, created: "2026-12-21T10:00:00Z" }],
};

describe("wallet validation", () => {
  it("accepts a consistent wallet", () => {
    expect(checkedWallet(base)).toBe(base);
  });
  it("rejects a balance that does not add up", () => {
    expect(() => checkedWallet({ ...base, available: 99 })).toThrow("Invalid wallet");
  });
  it("rejects a usage entry that adds credit", () => {
    expect(() =>
      checkedWallet({ ...base, entries: [{ id: 2, kind: "usage", delta: 5, created: "2026-12-21" }] }),
    ).toThrow();
  });
  it("accepts none to three packages, never more", () => {
    // A card an admin has switched off simply is not sent, so fewer than three is normal.
    expect(checkedWallet({ ...base, packages: base.packages.slice(0, 1) }).packages).toHaveLength(1);
    expect(checkedWallet({ ...base, packages: base.packages.slice(0, 2) }).packages).toHaveLength(2);
    expect(
      checkedWallet({ ...base, packages: [], instructions: "", payment: { link: "", instructions: "" } }).packages,
    ).toHaveLength(0);
    expect(() =>
      checkedWallet({ ...base, packages: [...base.packages, { ...base.packages[0], quote: "9".repeat(64) }] }),
    ).toThrow();
    expect(quote).toHaveLength(64);
  });
  it("allows at most one ribbon", () => {
    const two = base.packages.map((o) => ({ ...o, featured: true }));
    expect(() => checkedWallet({ ...base, packages: two })).toThrow();
  });
  it("needs somewhere to pay whenever something is on sale", () => {
    expect(() => checkedWallet({ ...base, payment: { link: "", instructions: " " }, instructions: "" })).toThrow();
    expect(checkedWallet({ ...base, payment: { link: "https://pay.example.test", instructions: "" } })).toBeTruthy();
    expect(
      checkedWallet({
        ...base,
        payment: { link: "", instructions: "" },
        instructions: "",
        sham_cash_account: "a".repeat(32),
      }),
    ).toBeTruthy();
    // An older backend sends only `instructions`.
    const legacy: Partial<Wallet> = { ...base };
    delete legacy.payment;
    expect(checkedWallet(legacy as Wallet).packages).toHaveLength(3);
  });
  it("lets only a web address become the payment link", () => {
    expect(isPaymentLink("")).toBe(true);
    expect(isPaymentLink("https://pay.example.test/a")).toBe(true);
    for (const bad of ["javascript:alert(1)", "intent://x", "pay.example.test", "ftp://x.test"]) {
      expect(isPaymentLink(bad)).toBe(false);
    }
    expect(() =>
      checkedWallet({ ...base, payment: { link: "javascript:alert(1)", instructions: "x" } }),
    ).toThrow();
  });
  it("labels new Syrian pounds and leaves other currencies alone", () => {
    expect(currencyLabel("SYP", "ar")).toBe("ل.س جديدة");
    expect(currencyLabel("SYP", "en")).toBe("new SYP");
    expect(currencyLabel("USD", "ar")).toBe("USD");
  });
  it("validates references and receipts", () => {
    expect(isValidReference("AB12 CD-34")).toBe(true);
    expect(isValidReference("ab")).toBe(false);
    expect(isValidReference("بيانات")).toBe(false);
    expect(receiptProblem({ type: "application/pdf", size: 10 })).toBe("type");
    expect(receiptProblem({ type: "image/png", size: 4 * 1024 * 1024 })).toBe("size");
    expect(receiptProblem({ type: "image/jpeg", size: 1000 })).toBeNull();
  });
});
