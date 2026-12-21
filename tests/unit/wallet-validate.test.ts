import { describe, expect, it } from "vitest";
import { checkedWallet, isValidReference, receiptProblem } from "@/features/wallet/validate";
import type { Wallet } from "@/features/wallet/types";

const quote = "a".repeat(64);
const base: Wallet = {
  balance: 120,
  available: 100,
  reserved: 20,
  welcome: 50,
  claimed: true,
  instructions: "حوّل إلى الحساب",
  packages: [1, 2, 3].map((n) => ({
    code: `p${n}`,
    amount: `${n}.00`,
    currency: "USD",
    tokens: n * 100,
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
  it("accepts only zero or three packages", () => {
    expect(() => checkedWallet({ ...base, packages: base.packages.slice(0, 2) })).toThrow();
    expect(checkedWallet({ ...base, packages: [], instructions: "" }).packages).toHaveLength(0);
    expect(quote).toHaveLength(64);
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
