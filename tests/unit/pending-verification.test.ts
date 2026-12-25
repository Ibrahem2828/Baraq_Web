import { beforeEach, describe, expect, it } from "vitest";
import {
  clearPendingVerification,
  readPendingVerification,
  savePendingVerification,
  secondsUntil,
} from "@/lib/auth/pending-verification";

beforeEach(() => window.sessionStorage.clear());

describe("pending verification", () => {
  it("round-trips the address with absolute deadlines", () => {
    savePendingVerification({ email: "a@b.co", expiresInSeconds: 600, resendAfterSeconds: 60 }, 1_000);
    const value = readPendingVerification();
    expect(value).toEqual({
      email: "a@b.co",
      channel: "email",
      phoneLastDigits: null,
      expiresAt: 601_000,
      resendAt: 61_000,
    });
    expect(secondsUntil(value!.resendAt, 31_000)).toBe(30);
    expect(secondsUntil(value!.resendAt, 99_000)).toBe(0);
  });

  it("keeps the SMS channel and masked phone suffix in sessionStorage", () => {
    savePendingVerification({
      email: "a@b.co",
      channel: "sms",
      phoneLastDigits: "4567",
      expiresInSeconds: 600,
      resendAfterSeconds: 48,
    });
    expect(readPendingVerification()).toMatchObject({
      email: "a@b.co",
      channel: "sms",
      phoneLastDigits: "4567",
    });
  });

  it("drops a malformed phone suffix and treats legacy records as email", () => {
    window.sessionStorage.setItem(
      "baraq.pendingVerification",
      JSON.stringify({ email: "a@b.co", channel: "sms", phoneLastDigits: "45x7" }),
    );
    expect(readPendingVerification()).toMatchObject({ channel: "sms", phoneLastDigits: null });
    window.sessionStorage.setItem(
      "baraq.pendingVerification",
      JSON.stringify({ email: "a@b.co", expiresAt: 1 }),
    );
    expect(readPendingVerification()).toMatchObject({ channel: "email", phoneLastDigits: null });
  });

  it("is empty after clearing, and for corrupt data", () => {
    savePendingVerification({ email: "a@b.co" });
    clearPendingVerification();
    expect(readPendingVerification()).toBeNull();
    window.sessionStorage.setItem("baraq.pendingVerification", "{not json");
    expect(readPendingVerification()).toBeNull();
    window.sessionStorage.setItem("baraq.pendingVerification", JSON.stringify({ email: 5 }));
    expect(readPendingVerification()).toBeNull();
  });

  it("never touches the URL", () => {
    savePendingVerification({ email: "a@b.co" });
    expect(window.location.href).not.toContain("a@b.co");
  });
});
