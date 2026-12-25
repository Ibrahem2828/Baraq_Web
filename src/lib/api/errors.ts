import type { ErrorEnvelope } from "./envelope";

/**
 * `ApiError.message` is a short, fixed, developer-facing string. It never
 * contains text the server (or the network stack) produced: a student-facing
 * message is always resolved from `code` / `backendCode` via the `errors`
 * i18n namespace (see `describeApiError`), so raw server text, exception
 * messages, SQL or paths cannot reach the screen even by accident.
 *
 * Normalized error shape used throughout the app. Ported from the mobile
 * app's `src/services/api/errorNormalizer.ts` `AppError`, with one deliberate
 * change: `code` drives a localized message via the `errors` i18n namespace
 * (`useApiErrorMessage`) instead of a hardcoded Arabic string, since the web
 * app must support both Arabic and English from day one.
 */
export type ApiErrorCode =
  | "NETWORK"
  | "TIMEOUT"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "VALIDATION"
  | "CONFLICT"
  | "PAYLOAD_TOO_LARGE"
  | "RATE_LIMIT"
  | "SUBSCRIPTION_LIMIT"
  | "SERVER"
  | "UNKNOWN";

/** A request id is shown to the student to quote to support: accept only a plain token. */
const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

export function sanitizeRequestId(value: unknown): string | undefined {
  return typeof value === "string" && REQUEST_ID_PATTERN.test(value) ? value : undefined;
}

/** Upper bound for a Retry-After we will honour in the UI (one hour). */
export const MAX_RETRY_AFTER_SECONDS = 3600;

/**
 * Parses a `Retry-After` header: either delta-seconds or an HTTP date.
 * Returns whole seconds >= 0, or undefined when absent/unparseable.
 */
export function parseRetryAfter(value: string | null | undefined, now: number = Date.now()): number | undefined {
  if (value === null || value === undefined) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  let seconds: number;
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    seconds = Math.ceil(Number(trimmed));
  } else {
    // An HTTP date starts with a weekday ("Wed, 21 Oct 2026 ..."); anything
    // else Date.parse might tolerate (e.g. "-5") is not a Retry-After.
    if (!/^[A-Za-z]{3,9},?\s/.test(trimmed)) return undefined;
    const date = Date.parse(trimmed);
    if (!Number.isFinite(date)) return undefined;
    seconds = Math.ceil((date - now) / 1000);
  }
  if (!Number.isFinite(seconds)) return undefined;
  return Math.min(Math.max(seconds, 0), MAX_RETRY_AFTER_SECONDS);
}

export class ApiError extends Error {
  code: ApiErrorCode;
  status?: number;
  fieldErrors?: Record<string, string[]>;
  requestId?: string;
  retryAfterSeconds?: number;
  /** Domain-specific backend code, e.g. `source_limit_reached`. Preserved for upsell UI. */
  backendCode?: string;

  constructor(params: {
    code: ApiErrorCode;
    message: string;
    status?: number;
    fieldErrors?: Record<string, string[]>;
    requestId?: string;
    retryAfterSeconds?: number;
    backendCode?: string;
  }) {
    super(params.message);
    this.name = "ApiError";
    this.code = params.code;
    this.status = params.status;
    this.fieldErrors = params.fieldErrors;
    this.requestId = params.requestId;
    this.retryAfterSeconds = params.retryAfterSeconds;
    this.backendCode = params.backendCode;
  }
}

const SUBSCRIPTION_LIMIT_CODES = new Set([
  "source_limit_reached",
  "collection_limit_reached",
  "storage_limit_exceeded",
  "file_size_limit_exceeded",
  "character_limit_reached",
  "character_not_allowed",
  "ai_request_limit_reached",
]);

/** Failures the BFF itself reports when it cannot reach / wait for the backend. */
const UPSTREAM_CODE_CLASS: Record<string, ApiErrorCode> = {
  upstream_timeout: "TIMEOUT",
  upstream_unreachable: "NETWORK",
};

function codeFromStatus(status: number | undefined, backendCode: string | undefined): ApiErrorCode {
  if (backendCode && SUBSCRIPTION_LIMIT_CODES.has(backendCode)) return "SUBSCRIPTION_LIMIT";
  if (backendCode && UPSTREAM_CODE_CLASS[backendCode]) return UPSTREAM_CODE_CLASS[backendCode];
  switch (status) {
    case 408:
      return "TIMEOUT";
    case 400:
    case 422:
      return "VALIDATION";
    case 401:
      return "UNAUTHORIZED";
    case 403:
      return "FORBIDDEN";
    case 404:
      return "NOT_FOUND";
    case 409:
      return "CONFLICT";
    case 413:
      return "PAYLOAD_TOO_LARGE";
    case 429:
      return "RATE_LIMIT";
    default:
      if (status && status >= 500) return "SERVER";
      return "UNKNOWN";
  }
}

/**
 * Field errors keep the backend's own strings only so callers can read
 * machine values (`error_code`, `retry_after_seconds`) or learn WHICH field
 * failed. Field text must never be rendered: forms show their own localized
 * message next to the field (see `fieldErrorNames`).
 */
function extractFieldErrors(errors: ErrorEnvelope["errors"]): Record<string, string[]> | undefined {
  if (!errors || typeof errors !== "object" || Array.isArray(errors)) return undefined;
  const result: Record<string, string[]> = {};
  for (const [key, value] of Object.entries(errors)) {
    if (key === "detail") continue;
    if (Array.isArray(value)) {
      result[key] = value.map(String);
    } else if (typeof value === "string") {
      result[key] = [value];
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

/** Builds an `ApiError` from a parsed backend error envelope + response metadata. */
export function fromErrorEnvelope(
  envelope: ErrorEnvelope | null,
  status: number,
  headers: Headers,
): ApiError {
  // The envelope comes from the network: trust nothing about its shape.
  const safeEnvelope = envelope && typeof envelope === "object" && !Array.isArray(envelope) ? envelope : null;
  const rawCode = safeEnvelope?.code;
  const backendCode = typeof rawCode === "string" && /^[a-z0-9_]{1,64}$/i.test(rawCode) ? rawCode : undefined;
  const requestId =
    sanitizeRequestId(safeEnvelope?.request_id) ?? sanitizeRequestId(headers.get("x-request-id"));
  const retryAfterSeconds = parseRetryAfter(headers.get("retry-after"));

  return new ApiError({
    code: codeFromStatus(status, backendCode),
    message: `API request failed (HTTP ${status})`,
    status,
    fieldErrors: extractFieldErrors(safeEnvelope?.errors),
    requestId,
    retryAfterSeconds,
    backendCode,
  });
}

export function fromNetworkError(error: unknown, requestId?: string): ApiError {
  // AbortSignal.timeout() rejects with a "TimeoutError", not an "AbortError";
  // it used to fall through to NETWORK, so a slow request was reported to the
  // student as "Couldn't reach the server".
  if (error instanceof DOMException && (error.name === "AbortError" || error.name === "TimeoutError")) {
    return new ApiError({
      code: "TIMEOUT",
      message: "Request timed out",
      requestId: sanitizeRequestId(requestId),
    });
  }
  // The underlying message ("Failed to fetch", a host name, ...) is dropped on purpose.
  return new ApiError({
    code: "NETWORK",
    message: "Network request failed",
    requestId: sanitizeRequestId(requestId),
  });
}

/** Names of the fields the backend rejected (never their server-written messages). */
export function fieldErrorNames(error: unknown): string[] {
  if (!(error instanceof ApiError) || !error.fieldErrors) return [];
  return Object.keys(error.fieldErrors).filter(
    (key) => key !== "error_code" && key !== "retry_after_seconds" && key !== "non_field_errors",
  );
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
