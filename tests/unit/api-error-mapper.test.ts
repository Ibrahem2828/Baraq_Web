import { describe, expect, it } from "vitest";
import {
  ApiError,
  fieldErrorNames,
  fromErrorEnvelope,
  fromNetworkError,
  parseRetryAfter,
  sanitizeRequestId,
} from "@/lib/api/errors";
import { DEFAULT_RATE_LIMIT_WAIT_SECONDS, describeApiError } from "@/lib/api/error-messages";
import arMessages from "@/messages/ar.json";
import enMessages from "@/messages/en.json";

const SERVER_LEAK =
  'IntegrityError at /api/v1/mistakes/: duplicate key value violates unique constraint "x" File "D:\\app\\views.py", line 12';

function fail(status: number, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  return fromErrorEnvelope(
    { success: false, message: SERVER_LEAK, ...extra } as never,
    status,
    new Headers(headers),
  );
}

describe("status class -> code, action and message", () => {
  const cases: Array<[string, number, string, string, boolean]> = [
    // label, status, code, action, retryable
    ["bad request", 400, "VALIDATION", "none", false],
    ["unprocessable", 422, "VALIDATION", "none", false],
    ["unauthorized", 401, "UNAUTHORIZED", "login", false],
    ["forbidden", 403, "FORBIDDEN", "none", false],
    ["not found", 404, "NOT_FOUND", "none", false],
    ["conflict", 409, "CONFLICT", "none", false],
    ["too large", 413, "PAYLOAD_TOO_LARGE", "none", false],
    ["throttled", 429, "RATE_LIMIT", "wait", true],
    ["server error", 500, "SERVER", "retry", true],
    ["bad gateway", 502, "SERVER", "retry", true],
    ["unavailable", 503, "SERVER", "retry", true],
    ["request timeout", 408, "TIMEOUT", "retry", true],
    ["unexpected 418", 418, "UNKNOWN", "retry", true],
  ];

  it.each(cases)("%s (%i)", (_label, status, code, action, retryable) => {
    const error = fail(status);
    expect(error.code).toBe(code);
    const described = describeApiError(error);
    expect(described.action).toBe(action);
    expect(described.retryable).toBe(retryable);
    expect(described.messageKey).toMatch(/^errors\./);
  });

  it("maps the BFF's own upstream failures to timeout / network", () => {
    expect(fail(504, { code: "upstream_timeout" }).code).toBe("TIMEOUT");
    expect(fail(502, { code: "upstream_unreachable" }).code).toBe("NETWORK");
    expect(describeApiError(fail(504, { code: "upstream_timeout" })).action).toBe("retry");
  });

  it("treats a network failure and a timeout as retryable", () => {
    expect(describeApiError(fromNetworkError(new TypeError("Failed to fetch"))).action).toBe("retry");
    const timeout = fromNetworkError(new DOMException("slow", "TimeoutError"));
    expect(timeout.code).toBe("TIMEOUT");
    expect(describeApiError(timeout).retryable).toBe(true);
    expect(fromNetworkError(new DOMException("x", "AbortError")).code).toBe("TIMEOUT");
  });

  it("keeps a plan-limit code specific (no retry) regardless of status", () => {
    const error = fail(400, { code: "source_limit_reached" });
    expect(error.code).toBe("SUBSCRIPTION_LIMIT");
    expect(describeApiError(error)).toMatchObject({
      messageKey: "errors.domain.source_limit_reached",
      action: "none",
    });
  });

  it("shows the request id for failures that are ours, not for 403/404", () => {
    expect(describeApiError(fail(500, { request_id: "req-123" })).requestId).toBe("req-123");
    expect(describeApiError(fail(404, { request_id: "req-123" })).requestId).toBeUndefined();
    expect(describeApiError(fail(403, { request_id: "req-123" })).requestId).toBeUndefined();
  });

  it("falls back to the response header for the request id", () => {
    expect(fail(500, {}, { "x-request-id": "hdr-9" }).requestId).toBe("hdr-9");
  });

  it("gives a non-ApiError (a bare Error, a string, null) the generic retryable message", () => {
    for (const thrown of [new Error(SERVER_LEAK), SERVER_LEAK, null, undefined, { weird: true }]) {
      expect(describeApiError(thrown)).toMatchObject({
        messageKey: "errors.UNKNOWN",
        action: "retry",
        retryable: true,
      });
    }
  });
});

describe("Retry-After", () => {
  const now = Date.parse("2026-12-24T10:00:00Z");

  it("parses delta-seconds", () => {
    expect(parseRetryAfter("30")).toBe(30);
    expect(parseRetryAfter(" 7 ")).toBe(7);
    expect(parseRetryAfter("0")).toBe(0);
    expect(parseRetryAfter("1.2")).toBe(2);
  });

  it("parses an HTTP date relative to now", () => {
    expect(parseRetryAfter("Thu, 24 Dec 2026 10:01:30 GMT", now)).toBe(90);
    expect(parseRetryAfter("Thu, 24 Dec 2026 09:00:00 GMT", now)).toBe(0);
  });

  it("caps an absurd wait at one hour and rejects garbage", () => {
    expect(parseRetryAfter("999999")).toBe(3600);
    for (const bad of ["", "   ", "soon", "-5", "NaN", "Infinity", null, undefined]) {
      expect(parseRetryAfter(bad as never)).toBeUndefined();
    }
  });

  it("drives the 429 wait, with a default when the header is missing", () => {
    const withHeader = fail(429, {}, { "retry-after": "42" });
    expect(describeApiError(withHeader)).toMatchObject({ action: "wait", retryAfterSeconds: 42 });
    const without = fail(429);
    expect(describeApiError(without).retryAfterSeconds).toBe(DEFAULT_RATE_LIMIT_WAIT_SECONDS);
  });
});

describe("never echoes server text", () => {
  it("does not put server text into ApiError.message (any status)", () => {
    for (const status of [400, 401, 403, 404, 409, 422, 429, 500, 503]) {
      const error = fail(status, { errors: { detail: SERVER_LEAK, question_text: [SERVER_LEAK] } });
      expect(error.message).not.toContain("IntegrityError");
      expect(error.message).not.toContain("views.py");
      expect(error.message).toBe(`API request failed (HTTP ${status})`);
    }
  });

  it("drops the network stack's message", () => {
    const error = fromNetworkError(new TypeError("connect ECONNREFUSED 10.0.0.5:5432 /var/app/db.py"));
    expect(error.message).toBe("Network request failed");
  });

  it("never offers a message that is not from the catalogue, in both languages", () => {
    const catalogues = [enMessages, arMessages] as Array<Record<string, unknown>>;
    for (const status of [400, 401, 403, 404, 409, 422, 429, 500, 503]) {
      const described = describeApiError(fail(status, { code: "some_unmapped_code" }));
      for (const catalogue of catalogues) {
        const text = described.messageKey
          .split(".")
          .reduce<unknown>((node, key) => (node as Record<string, unknown>)?.[key], catalogue);
        expect(typeof text).toBe("string");
        expect(text).not.toContain("IntegrityError");
      }
    }
  });

  it("exposes which fields failed, not what the server said about them", () => {
    const error = fail(422, {
      errors: { question_text: [SERVER_LEAK], explanation: "too long", detail: "x" },
    });
    expect(fieldErrorNames(error)).toEqual(["question_text", "explanation"]);
    expect(describeApiError(error).fieldNames).toEqual(["question_text", "explanation"]);
    expect(JSON.stringify(describeApiError(error))).not.toContain("IntegrityError");
  });

  it("ignores machine keys when listing failed fields", () => {
    const error = fail(400, { errors: { error_code: ["email_not_verified"], retry_after_seconds: ["5"] } });
    expect(fieldErrorNames(error)).toEqual([]);
    expect(error.fieldErrors?.error_code?.[0]).toBe("email_not_verified");
  });
});

describe("unknown and hostile envelope shapes", () => {
  it.each([
    ["null", null],
    ["a string", "<html>502</html>"],
    ["an array", [1, 2]],
    ["a number", 7],
    ["empty object", {}],
  ])("survives %s as the body", (_label, body) => {
    const error = fromErrorEnvelope(body as never, 500, new Headers());
    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe("SERVER");
    expect(error.fieldErrors).toBeUndefined();
  });

  it("ignores a non-string or exotic backend code", () => {
    expect(fail(500, { code: { a: 1 } }).backendCode).toBeUndefined();
    expect(fail(500, { code: "has spaces and <b>html</b>" }).backendCode).toBeUndefined();
  });

  it("rejects a request id that is not a plain token", () => {
    expect(sanitizeRequestId("web-abc123-xyz")).toBe("web-abc123-xyz");
    for (const bad of ["a b", "<script>", "x".repeat(65), "", 5, null, undefined, "a/../b"]) {
      expect(sanitizeRequestId(bad)).toBeUndefined();
    }
    expect(fail(500, { request_id: "<img src=x onerror=alert(1)>" }).requestId).toBeUndefined();
  });

  it("an unmapped domain code degrades to the class message", () => {
    expect(describeApiError(fail(500, { code: "brand_new_backend_code" })).messageKey).toBe("errors.SERVER");
    expect(describeApiError(fail(404, { code: "brand_new_backend_code" })).messageKey).toBe("errors.NOT_FOUND");
  });
});
