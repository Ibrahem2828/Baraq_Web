"use client";

import { CSRF_COOKIE } from "@/lib/auth/cookie-names";
import { readClientCookie } from "@/lib/utils/cookies-client";
import { ApiError, fromErrorEnvelope, fromNetworkError } from "./errors";
import type { ErrorEnvelope, SuccessEnvelope } from "./envelope";

/** Header the server's `validateMutationCsrf` compares against the CSRF cookie. */
export const CSRF_HEADER = "X-CSRF-Token";

/** Same-origin route handler that issues (or returns) the readable CSRF cookie. */
export const CSRF_ENDPOINT = "/api/auth/csrf";

let csrfTokenPromise: Promise<string> | null = null;

async function requestCsrfToken(): Promise<string> {
  let response: Response;
  try {
    response = await fetch(CSRF_ENDPOINT, { credentials: "same-origin" });
  } catch (error) {
    throw fromNetworkError(error);
  }
  if (!response.ok) {
    const envelope = (await response.json().catch(() => null)) as ErrorEnvelope | null;
    throw fromErrorEnvelope(envelope, response.status, response.headers);
  }
  const envelope = (await response.json()) as SuccessEnvelope<{ csrfToken?: unknown }>;
  const token = envelope?.data?.csrfToken;
  if (typeof token !== "string" || token.length === 0) {
    throw new ApiError({ code: "UNKNOWN", message: "Missing CSRF token" });
  }
  return token;
}

/**
 * The double-submit CSRF token for a mutating same-origin request.
 *
 * Reads the readable `baraq_csrf` cookie (set by the auth/csrf route), and
 * only when it is absent fetches `/api/auth/csrf`. Concurrent callers share
 * one in-flight fetch; the shared promise is cleared as soon as it settles so
 * a failed fetch can be retried and a rotated token is picked up next time.
 */
export async function ensureCsrfToken(): Promise<string> {
  const existing = readClientCookie(CSRF_COOKIE);
  if (existing) return existing;

  if (!csrfTokenPromise) {
    csrfTokenPromise = requestCsrfToken().finally(() => {
      csrfTokenPromise = null;
    });
  }
  return csrfTokenPromise;
}

/** Sets the CSRF header on `headers` (a new `Headers` when omitted) and returns it. */
export async function withCsrfToken(headers: Headers = new Headers()): Promise<Headers> {
  headers.set(CSRF_HEADER, await ensureCsrfToken());
  return headers;
}
