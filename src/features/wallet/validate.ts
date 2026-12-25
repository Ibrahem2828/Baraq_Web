import type { Wallet } from "./types";

/** A transfer reference: 4-64 letters/digits, spaces and dashes allowed between them. */
export function isValidReference(reference: string): boolean {
  return (
    /^[A-Za-z0-9 -]{1,90}$/.test(reference) &&
    /^[A-Za-z0-9]{4,64}$/.test(reference.replace(/[ -]/g, ""))
  );
}

/** Empty, or an http(s) address: the link becomes a tappable link, so no other scheme may through. */
export function isPaymentLink(link: string): boolean {
  if (link === "") return true;
  try {
    const url = new URL(link);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/** The label shown beside a price. New Syrian pounds are the product's currency. */
export function currencyLabel(code: string, locale: string): string {
  if (code === "SYP") return locale === "ar" ? "ل.س جديدة" : "new SYP";
  return code;
}

export const RECEIPT_MAX_BYTES = 3 * 1024 * 1024;
export const RECEIPT_TYPES = ["image/jpeg", "image/png"] as const;

/** Why a chosen receipt file is unusable, or null when it is fine. */
export function receiptProblem(file: { type: string; size: number }): "type" | "size" | null {
  if (!(RECEIPT_TYPES as readonly string[]).includes(file.type)) return "type";
  if (file.size < 1 || file.size > RECEIPT_MAX_BYTES) return "size";
  return null;
}

const isCount = (n: unknown): n is number => Number.isSafeInteger(n) && (n as number) >= 0;

/**
 * Rejects a wallet payload that is internally inconsistent instead of showing
 * wrong money. Mirrors the mobile app's check, so both clients agree on what a
 * trustworthy response looks like.
 */
export function checkedWallet(w: Wallet): Wallet {
  // An older backend sends only `instructions`; read the new block when it is there.
  const link = w.payment?.link ?? "";
  const words = w.payment?.instructions ?? w.instructions ?? "";
  const hasAccount = typeof w.sham_cash_account === "string" && w.sham_cash_account.trim().length > 0;
  const countsOk = [w.balance, w.available, w.reserved, w.welcome].every(isCount);
  const packagesOk =
    Array.isArray(w.packages) &&
    w.packages.length <= 3 &&
    new Set(w.packages.map((o) => o.quote)).size === w.packages.length &&
    w.packages.every(
      (o) =>
        /^\d+\.\d{2}$/.test(o.amount) &&
        Number(o.amount) > 0 &&
        /^[A-Z]{3}$/.test(o.currency) &&
        Number.isSafeInteger(o.tokens) &&
        o.tokens > 0 &&
        typeof o.name_ar === "string" &&
        typeof o.name_en === "string" &&
        Array.isArray(o.features_ar) &&
        Array.isArray(o.features_en) &&
        typeof o.featured === "boolean" &&
        /^[a-f0-9]{64}$/.test(o.quote),
    ) &&
    w.packages.filter((o) => o.featured).length <= 1 &&
    // Something to pay with: a link, words that say how, or the configured Sham Cash account.
    (w.packages.length === 0 || (isPaymentLink(link) && Boolean(link || words.trim() || hasAccount)));
  const paymentsOk =
    Array.isArray(w.payments) &&
    w.payments.every(
      (p) =>
        ["credited", "pending", "rejected"].includes(p.status) &&
        (p.status === "credited") === p.approved &&
        Number.isSafeInteger(p.tokens) &&
        isValidReference(p.reference),
    );
  const entriesOk =
    Array.isArray(w.entries) &&
    w.entries.every(
      (e) =>
        ["welcome", "cash", "usage"].includes(e.kind) &&
        Number.isSafeInteger(e.delta) &&
        e.delta !== 0 &&
        (e.kind === "usage") === e.delta < 0,
    );
  if (
    !countsOk ||
    w.balance - w.reserved !== w.available ||
    typeof w.claimed !== "boolean" ||
    !packagesOk ||
    !paymentsOk ||
    !entriesOk
  ) {
    throw new Error("Invalid wallet");
  }
  return w;
}
