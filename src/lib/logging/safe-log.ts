/**
 * Logging that cannot leak a student's secrets or personal data.
 *
 * Every console/log call in this app goes through `logError` / `logWarn`
 * (server and browser). Anything that could carry a credential or personal
 * data is redacted *before* it is written: emails, JWTs, Bearer headers,
 * `password=`/`token=`/`code=`-style pairs, and whole query strings (which
 * can hold reset tokens or emails). Request ids, status codes and error
 * names are kept: they are what support needs.
 */

const REDACTED = "[redacted]";

const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const JWT_PATTERN = /eyJ[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]{6,}\.[A-Za-z0-9_-]*/g;
const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9._~+/=-]+/gi;
const SECRET_PAIR_PATTERN =
  /\b(password|passwd|pwd|token|access|refresh|code|otp|secret|authorization|cookie|csrf|email|uid|full_name|phone)(["']?\s*[:=]\s*)(["']?)[^\s"',&}]+/gi;
const QUERY_STRING_PATTERN = /\?[A-Za-z0-9_%.~+-]+=[^\s"')]*/g;

const SENSITIVE_KEYS =
  /^(password|passwd|pwd|token|access|refresh|code|otp|secret|authorization|cookie|set-cookie|csrf|csrftoken|email|full_name|first_name|last_name|phone|uid|current_password|new_password)$/i;

/** Redacts secrets and personal data from free text. */
export function redactString(value: string): string {
  return value
    .replace(JWT_PATTERN, REDACTED)
    .replace(BEARER_PATTERN, `Bearer ${REDACTED}`)
    .replace(EMAIL_PATTERN, REDACTED)
    .replace(SECRET_PAIR_PATTERN, (_match, key: string, sep: string) => `${key}${sep}${REDACTED}`)
    .replace(QUERY_STRING_PATTERN, `?${REDACTED}`);
}

/** Redacts a structured log context, by key name and by value content. */
export function redactValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "string") return redactString(value);
  if (typeof value === "number" || typeof value === "boolean") return value;
  if (depth >= 4) return REDACTED;
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => redactValue(item, depth + 1));
  if (typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      result[key] = SENSITIVE_KEYS.test(key) ? REDACTED : redactValue(child, depth + 1);
    }
    return result;
  }
  return REDACTED;
}

export interface SafeErrorInfo {
  name: string;
  message: string;
  stack?: string;
}

/** A loggable, redacted view of any thrown value. */
export function safeErrorInfo(error: unknown): SafeErrorInfo {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: redactString(error.message).slice(0, 300),
      stack: error.stack ? redactString(error.stack).split("\n").slice(0, 8).join("\n") : undefined,
    };
  }
  return { name: "NonError", message: redactString(String(error)).slice(0, 300) };
}

export function logError(scope: string, error: unknown, context?: Record<string, unknown>): void {
  console.error(`[${scope}]`, {
    ...(context ? (redactValue(context) as Record<string, unknown>) : {}),
    error: safeErrorInfo(error),
  });
}

export function logWarn(scope: string, context?: Record<string, unknown>): void {
  console.warn(`[${scope}]`, context ? redactValue(context) : undefined);
}
