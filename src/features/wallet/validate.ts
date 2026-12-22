import type { Wallet } from "./types";

/** A transfer reference: 4-64 letters/digits, spaces and dashes allowed between them. */
export function isValidReference(reference: string): boolean {
  return (
    /^[A-Za-z0-9 -]{1,90}$/.test(reference) &&
    /^[A-Za-z0-9]{4,64}$/.test(reference.replace(/[ -]/g, ""))
  );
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
  const countsOk = [w.balance, w.available, w.reserved, w.welcome].every(isCount);
  const packagesOk =
    Array.isArray(w.packages) &&
    [0, 3].includes(w.packages.length) &&
    new Set(w.packages.map((o) => o.quote)).size === w.packages.length &&
    w.packages.every(
      (o) =>
        /^\d+\.\d{2}$/.test(o.amount) &&
        Number(o.amount) > 0 &&
        /^[A-Z]{3}$/.test(o.currency) &&
        Number.isSafeInteger(o.tokens) &&
        o.tokens > 0 &&
        /^[a-f0-9]{64}$/.test(o.quote),
    ) &&
    (w.packages.length === 0 || w.instructions.trim().length > 0);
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
