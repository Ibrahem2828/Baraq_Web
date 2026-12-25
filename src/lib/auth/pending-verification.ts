/**
 * Carries the address awaiting email verification from the register/login page
 * to the verify-email page WITHOUT putting it in the URL.
 *
 * An email in a query string ends up in browser history, server and proxy
 * access logs and `Referer` headers. `sessionStorage` is per-tab, never sent
 * anywhere and is dropped when the tab closes; it also survives a reload of
 * the verify page, which the old query string did too. The cooldown and expiry
 * are stored as absolute times so a reload resumes them instead of resetting.
 */
const STORAGE_KEY = "baraq.pendingVerification";

export interface PendingVerification {
  email: string;
  /** Epoch ms when the current code expires, if known. */
  expiresAt: number | null;
  /** Epoch ms when "resend" becomes available, if known. */
  resendAt: number | null;
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function savePendingVerification(
  input: { email: string; expiresInSeconds?: number; resendAfterSeconds?: number },
  now: number = Date.now(),
): void {
  const value: PendingVerification = {
    email: input.email,
    expiresAt: input.expiresInSeconds ? now + input.expiresInSeconds * 1000 : null,
    resendAt: input.resendAfterSeconds ? now + input.resendAfterSeconds * 1000 : null,
  };
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage full or blocked: the verify page then asks the student to start again.
  }
}

export function readPendingVerification(): PendingVerification | null {
  try {
    const raw = storage()?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<PendingVerification>;
    if (typeof value.email !== "string" || !value.email.includes("@")) return null;
    return {
      email: value.email,
      expiresAt: typeof value.expiresAt === "number" ? value.expiresAt : null,
      resendAt: typeof value.resendAt === "number" ? value.resendAt : null,
    };
  } catch {
    return null;
  }
}

export function clearPendingVerification(): void {
  try {
    storage()?.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** Whole seconds from `now` until `at` (0 when past or unknown). */
export function secondsUntil(at: number | null, now: number = Date.now()): number {
  return at === null ? 0 : Math.max(0, Math.ceil((at - now) / 1000));
}
