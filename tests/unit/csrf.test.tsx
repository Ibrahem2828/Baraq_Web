import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CSRF_COOKIE } from "@/lib/auth/cookie-names";
import { CSRF_ENDPOINT, CSRF_HEADER, ensureCsrfToken, withCsrfToken } from "@/lib/api/csrf";
import { apiClient, postJson } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { useLogin, useLogout, useVerifyEmail } from "@/lib/auth/client";
import { queryKeys } from "@/lib/query/keys";

function setCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/`;
}

function clearCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
}

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

function ok(data: unknown, status = 200) {
  return jsonResponse({ success: true, message: "Success", data }, status);
}

const fetchMock = vi.fn();

beforeEach(() => {
  clearCookie(CSRF_COOKIE);
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  clearCookie(CSRF_COOKIE);
  vi.unstubAllGlobals();
});

describe("ensureCsrfToken", () => {
  it("uses the readable CSRF cookie when present and does not hit the network", async () => {
    setCookie(CSRF_COOKIE, "cookie-token");
    await expect(ensureCsrfToken()).resolves.toBe("cookie-token");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches /api/auth/csrf with same-origin credentials when the cookie is absent", async () => {
    fetchMock.mockResolvedValueOnce(ok({ csrfToken: "fetched-token" }));
    await expect(ensureCsrfToken()).resolves.toBe("fetched-token");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(CSRF_ENDPOINT, { credentials: "same-origin" });
  });

  it("shares one in-flight fetch between concurrent callers and refreshes after it settles", async () => {
    let resolveFetch!: (response: Response) => void;
    fetchMock.mockImplementationOnce(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );

    const first = ensureCsrfToken();
    const second = ensureCsrfToken();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolveFetch(ok({ csrfToken: "fresh-token" }));
    await expect(Promise.all([first, second])).resolves.toEqual(["fresh-token", "fresh-token"]);

    // Still no cookie (e.g. cookies blocked): the next call starts a new fetch.
    fetchMock.mockResolvedValueOnce(ok({ csrfToken: "second-token" }));
    await expect(ensureCsrfToken()).resolves.toBe("second-token");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("picks up the cookie the csrf route sets once the fetch has completed", async () => {
    fetchMock.mockResolvedValueOnce(ok({ csrfToken: "fresh-token" }));
    await expect(ensureCsrfToken()).resolves.toBe("fresh-token");

    setCookie(CSRF_COOKIE, "fresh-token");
    await expect(ensureCsrfToken()).resolves.toBe("fresh-token");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("clears the shared promise after a failure so a retry fetches again", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ success: false, message: "busy" }, 503, { "x-request-id": "req-9" }),
    );
    await expect(ensureCsrfToken()).rejects.toMatchObject({
      name: "ApiError",
      code: "SERVER",
      status: 503,
      requestId: "req-9",
    });

    fetchMock.mockResolvedValueOnce(ok({ csrfToken: "recovered" }));
    await expect(ensureCsrfToken()).resolves.toBe("recovered");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("maps CSRF endpoint failures to ApiError instead of leaking raw errors", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("connect ECONNREFUSED 10.0.0.5:8000"));
    await expect(ensureCsrfToken()).rejects.toMatchObject({
      name: "ApiError",
      code: "NETWORK",
      message: "Network request failed",
    });

    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { success: false, message: "slow down", code: "rate_limited" },
        429,
        { "retry-after": "7" },
      ),
    );
    await expect(ensureCsrfToken()).rejects.toMatchObject({
      name: "ApiError",
      code: "RATE_LIMIT",
      status: 429,
      retryAfterSeconds: 7,
    });

    fetchMock.mockResolvedValueOnce(ok({}));
    await expect(ensureCsrfToken()).rejects.toMatchObject({ name: "ApiError", code: "UNKNOWN" });
  });
});

describe("withCsrfToken", () => {
  it("sets the CSRF header on a fresh Headers", async () => {
    setCookie(CSRF_COOKIE, "cookie-token");
    const headers = await withCsrfToken();
    expect(headers.get(CSRF_HEADER)).toBe("cookie-token");
    expect(headers.get("x-csrf-token")).toBe("cookie-token");
  });

  it("mutates and returns the provided Headers, preserving existing headers", async () => {
    setCookie(CSRF_COOKIE, "cookie-token");
    const base = new Headers({ "Content-Type": "application/json", "X-Request-ID": "req-1" });
    const result = await withCsrfToken(base);
    expect(result).toBe(base);
    expect(result.get("Content-Type")).toBe("application/json");
    expect(result.get("X-Request-ID")).toBe("req-1");
    expect(result.get(CSRF_HEADER)).toBe("cookie-token");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("fetches the token first when no cookie is readable", async () => {
    fetchMock.mockResolvedValueOnce(ok({ csrfToken: "fetched-token" }));
    const headers = await withCsrfToken();
    expect(headers.get(CSRF_HEADER)).toBe("fetched-token");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(CSRF_ENDPOINT, { credentials: "same-origin" });
  });
});

describe("postJson", () => {
  it("posts JSON with the CSRF header and same-origin credentials, and unwraps the envelope", async () => {
    setCookie(CSRF_COOKIE, "csrf-1");
    fetchMock.mockResolvedValueOnce(
      ok({ user: { id: 1, email: "student@example.com" } }),
    );

    const data = await postJson<{ user: { id: number } }>("/api/auth/login", {
      email: "student@example.com",
      password: "pw",
    });
    expect(data).toEqual({ user: { id: 1, email: "student@example.com" } });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/login");
    expect(url.startsWith("/api/bff")).toBe(false);
    expect(init.method).toBe("POST");
    expect(init.credentials).toBe("same-origin");
    expect(init.body).toBe(JSON.stringify({ email: "student@example.com", password: "pw" }));
    const headers = init.headers as Headers;
    expect(headers.get("Content-Type")).toBe("application/json");
    expect(headers.get(CSRF_HEADER)).toBe("csrf-1");
  });

  it("fetches a CSRF token before posting when no cookie is present", async () => {
    fetchMock
      .mockResolvedValueOnce(ok({ csrfToken: "fetched-csrf" }))
      .mockResolvedValueOnce(ok({ ok: true }));

    await expect(postJson("/api/auth/logout", {})).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(CSRF_ENDPOINT);
    expect(fetchMock.mock.calls[1]?.[0]).toBe("/api/auth/logout");
    const headers = (fetchMock.mock.calls[1]?.[1] as RequestInit).headers as Headers;
    expect(headers.get(CSRF_HEADER)).toBe("fetched-csrf");
  });

  it("maps error envelopes to ApiError with status, backendCode and field errors", async () => {
    setCookie(CSRF_COOKIE, "csrf-1");
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          success: false,
          message: "invalid code",
          code: "otp_invalid",
          errors: { code: ["invalid code"] },
        },
        400,
      ),
    );

    const error = await postJson("/api/auth/verify-email", { email: "a@b.c", code: "000000" }).catch(
      (caught: unknown) => caught,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: "VALIDATION",
      status: 400,
      backendCode: "otp_invalid",
      fieldErrors: { code: ["invalid code"] },
    });
    expect((error as Error).message).not.toContain("invalid code");
  });

  it("maps non-JSON error responses and network failures to ApiError", async () => {
    setCookie(CSRF_COOKIE, "csrf-1");
    fetchMock.mockResolvedValueOnce(new Response("<html>bad gateway</html>", { status: 502 }));
    await expect(postJson("/api/auth/login", {})).rejects.toMatchObject({
      name: "ApiError",
      code: "SERVER",
      status: 502,
    });

    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await expect(postJson("/api/auth/login", {})).rejects.toMatchObject({
      name: "ApiError",
      code: "NETWORK",
      message: "Network request failed",
    });
  });
});

describe("apiClient shares the CSRF helper", () => {
  it("attaches the CSRF header to mutating BFF calls only", async () => {
    setCookie(CSRF_COOKIE, "cookie-token");
    fetchMock
      .mockResolvedValueOnce(ok({ id: 5 }, 201))
      .mockResolvedValueOnce(ok({ id: 5 }));

    await expect(apiClient.post("quizzes/", { title: "Quiz" })).resolves.toEqual({ id: 5 });
    const [postUrl, postInit] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(postUrl).toBe("/api/bff/quizzes");
    expect((postInit.headers as Headers).get(CSRF_HEADER)).toBe("cookie-token");
    expect((postInit.headers as Headers).get("X-Request-ID")).toBeTruthy();

    await expect(apiClient.get("quizzes/5")).resolves.toEqual({ id: 5 });
    const [getUrl, getInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(getUrl).toBe("/api/bff/quizzes/5");
    expect((getInit.headers as Headers).get(CSRF_HEADER)).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("exposes the same ensureCsrfToken from the api client module", async () => {
    const clientModule = await import("@/lib/api/client");
    setCookie(CSRF_COOKIE, "shared-token");
    await expect(clientModule.ensureCsrfToken()).resolves.toBe("shared-token");
  });
});

function createQueryClient() {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

function wrapperFor(client: QueryClient) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  };
}

describe("auth client reuses postJson", () => {
  it("useLogin posts to /api/auth/login with CSRF and caches the returned user", async () => {
    setCookie(CSRF_COOKIE, "csrf-login");
    const user = { id: 7, full_name: "Visible Student" };
    fetchMock.mockResolvedValueOnce(ok({ user }));
    const client = createQueryClient();
    const { result } = renderHook(() => useLogin(), { wrapper: wrapperFor(client) });

    let returned: unknown;
    await act(async () => {
      returned = await result.current.mutateAsync({
        email: "student@example.com",
        password: "pw",
      });
    });

    expect(returned).toEqual({ user });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/login");
    expect(init.method).toBe("POST");
    expect((init.headers as Headers).get(CSRF_HEADER)).toBe("csrf-login");
    expect((init.headers as Headers).get("Content-Type")).toBe("application/json");
    expect(JSON.parse(String(init.body))).toEqual({
      email: "student@example.com",
      password: "pw",
    });
    expect(client.getQueryData(queryKeys.auth.me())).toEqual(user);
  });

  it("useLogin rejects with the mapped ApiError for a wrong password", async () => {
    setCookie(CSRF_COOKIE, "csrf-login");
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { success: false, message: "bad credentials", code: "invalid_credentials" },
        401,
      ),
    );
    const client = createQueryClient();
    const { result } = renderHook(() => useLogin(), { wrapper: wrapperFor(client) });

    let caught: unknown;
    await act(async () => {
      caught = await result.current
        .mutateAsync({ email: "student@example.com", password: "wrong" })
        .catch((error: unknown) => error);
    });
    expect(caught).toBeInstanceOf(ApiError);
    expect(caught).toMatchObject({
      code: "UNAUTHORIZED",
      status: 401,
      backendCode: "invalid_credentials",
    });
  });

  it("useVerifyEmail posts the OTP to /api/auth/verify-email and caches the user", async () => {
    setCookie(CSRF_COOKIE, "csrf-verify");
    const user = { id: 8, full_name: "Verified Student" };
    fetchMock.mockResolvedValueOnce(ok({ user }));
    const client = createQueryClient();
    const { result } = renderHook(() => useVerifyEmail(), { wrapper: wrapperFor(client) });

    await act(async () => {
      await result.current.mutateAsync({ email: "student@example.com", code: "123456" });
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/verify-email");
    expect((init.headers as Headers).get(CSRF_HEADER)).toBe("csrf-verify");
    expect(JSON.parse(String(init.body))).toEqual({
      email: "student@example.com",
      code: "123456",
    });
    expect(client.getQueryData(queryKeys.auth.me())).toEqual(user);
  });

  it("useLogout posts an empty JSON object and clears the query cache", async () => {
    setCookie(CSRF_COOKIE, "csrf-logout");
    fetchMock.mockResolvedValueOnce(ok({}));
    const client = createQueryClient();
    client.setQueryData(queryKeys.auth.me(), { id: 7 });
    const { result } = renderHook(() => useLogout(), { wrapper: wrapperFor(client) });

    await act(async () => {
      await result.current.mutateAsync();
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/auth/logout");
    expect(init.body).toBe("{}");
    expect((init.headers as Headers).get(CSRF_HEADER)).toBe("csrf-logout");
    expect(client.getQueryData(queryKeys.auth.me())).toBeUndefined();
  });
});
