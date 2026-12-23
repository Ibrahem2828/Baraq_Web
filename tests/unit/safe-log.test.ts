import { afterEach, describe, expect, it, vi } from "vitest";
import { logError, redactString, redactValue, safeErrorInfo } from "@/lib/logging/safe-log";

const JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VyX2lkIjoiMSJ9.abcdefghijklmnopqrstuvwxyz012345";

describe("redactString", () => {
  it("removes emails, JWTs and Bearer tokens", () => {
    const out = redactString(`user med.student@example.com sent Bearer ${JWT} and ${JWT}`);
    expect(out).not.toContain("med.student");
    expect(out).not.toContain("eyJ");
    expect(out).toContain("[redacted]");
  });

  it("removes password / otp / token pairs in any common form", () => {
    for (const text of [
      "password=StrongPass123!",
      'password: "StrongPass123!"',
      '{"code":"123456"}',
      "otp=654321&x=1",
      "refresh=abc.def",
    ]) {
      const out = redactString(text);
      expect(out).not.toContain("StrongPass123");
      expect(out).not.toContain("123456");
      expect(out).not.toContain("654321");
      expect(out).not.toContain("abc.def");
    }
  });

  it("drops whole query strings (they can carry reset tokens or emails)", () => {
    const out = redactString("GET /reset-password?uid=MQ&token=abc-123 failed");
    expect(out).not.toContain("abc-123");
    expect(out).not.toContain("uid=MQ");
  });

  it("keeps what support needs: request ids, status, route", () => {
    const out = redactString("req web-lq1x-ab12cd failed with 502 on /api/v1/mistakes/");
    expect(out).toContain("web-lq1x-ab12cd");
    expect(out).toContain("502");
    expect(out).toContain("/api/v1/mistakes/");
  });
});

describe("redactValue", () => {
  it("redacts by key name, deeply, and by value content", () => {
    const out = redactValue({
      requestId: "web-1",
      email: "a@b.co",
      nested: { password: "x", note: "mail a@b.co now", list: [{ token: "t" }] },
    }) as { requestId: string; email: string; nested: { password: string; note: string; list: Array<{ token: string }> } };
    expect(out.requestId).toBe("web-1");
    expect(out.email).toBe("[redacted]");
    expect(out.nested.password).toBe("[redacted]");
    expect(out.nested.note).not.toContain("a@b.co");
    expect(out.nested.list[0].token).toBe("[redacted]");
  });

  it("does not recurse forever on a deep or cyclic structure", () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(() => redactValue(cyclic)).not.toThrow();
  });
});

describe("safeErrorInfo / logError", () => {
  afterEach(() => vi.restoreAllMocks());

  it("redacts the message and stack of an Error", () => {
    const error = new Error("login failed for med.student@example.com with password=Secret1!");
    const info = safeErrorInfo(error);
    expect(info.message).not.toContain("med.student");
    expect(info.message).not.toContain("Secret1");
    expect(info.stack ?? "").not.toContain("med.student");
  });

  it("logs a thrown non-Error without leaking it", () => {
    expect(safeErrorInfo(`token=${JWT}`).message).not.toContain("eyJ");
  });

  it("writes only redacted context to the console", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logError("scope", new Error("boom for a@b.co"), { email: "a@b.co", digest: "d1" });
    const written = JSON.stringify(spy.mock.calls);
    expect(written).not.toContain("a@b.co");
    expect(written).toContain("d1");
  });
});
