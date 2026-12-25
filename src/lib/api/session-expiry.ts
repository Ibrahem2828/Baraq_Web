import { isSafeRedirectPath } from "@/lib/utils/safe-redirect";
import { routing } from "@/i18n/routing";

/** Paths where a 401 is part of the flow (wrong password, bad OTP) and must NOT bounce to login. */
const AUTH_SEGMENTS = new Set([
  "login",
  "register",
  "forgot-password",
  "reset-password",
  "verify-email",
]);

export interface SessionExpiryTarget {
  /** Where to send the student, or null when no redirect should happen. */
  href: string | null;
}

/**
 * Decides where an expired session sends the student. Pure so the loop
 * guarantees are unit-tested:
 *  - never from an auth page (the login form's own 401 is "wrong password");
 *  - the return path is the current pathname only: no query string (it could
 *    carry personal data) and only if it is a same-origin path;
 *  - already-redirecting is tracked by the caller (one redirect per page load).
 */
export function sessionExpiryTarget(pathname: string): SessionExpiryTarget {
  const segments = pathname.split("/").filter(Boolean);
  const hasLocale = (routing.locales as readonly string[]).includes(segments[0] ?? "");
  const locale = hasLocale ? segments[0] : routing.defaultLocale;
  const first = hasLocale ? segments[1] : segments[0];
  if (first && AUTH_SEGMENTS.has(first)) return { href: null };
  const back = isSafeRedirectPath(pathname) && pathname.length <= 200 ? pathname : `/${locale}`;
  return { href: `/${locale}/login?next=${encodeURIComponent(back)}` };
}

let redirecting = false;

/** Browser side effect: full navigation to the login page, at most once per page load. */
export function redirectToLoginOnce(pathname: string, navigate: (href: string) => void): boolean {
  if (redirecting) return false;
  const { href } = sessionExpiryTarget(pathname);
  if (!href) return false;
  redirecting = true;
  navigate(href);
  return true;
}

/** Test hook. */
export function resetSessionExpiryGuard(): void {
  redirecting = false;
}
