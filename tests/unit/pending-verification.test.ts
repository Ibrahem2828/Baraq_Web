import { beforeEach, describe, expect, it } from "vitest";
import {
  clearPendingVerification,
  readPendingVerification,
  savePendingVerification,
  secondsUntil,
} from "@/lib/auth/pending-verification";

beforeEach(() => window.sessionStorage.clear());

describe("pending email verification", () => {
  it("round-trips the address with absolute deadlines", () => {
    savePendingVerification({ email: "a@b.co", expiresInSeconds: 600, resendAfterSeconds: 60 }, 1_000);
    const value = readPendingVerification();
    expect(value).toEqual({ email: "a@b.co", expiresAt: 601_000, resendAt: 61_000 });
    expect(secondsUntil(value!.resendAt, 31_000)).toBe(30);
    expect(secondsUntil(value!.resendAt, 99_000)).toBe(0);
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
