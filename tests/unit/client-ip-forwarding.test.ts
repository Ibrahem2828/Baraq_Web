// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// The incoming request's headers and cookie jar, as next/headers would see
// them inside a route handler. backendFetch is the real one; only the global
// fetch is stubbed, so nothing leaves the process.
const state = vi.hoisted(() => ({
  incoming: new Headers(),
  jar: new Map<string, string>(),
}));

vi.mock("next/headers", () => ({
  headers: async () => state.incoming,
  cookies: async () => ({
    get: (name: string) => (state.jar.has(name) ? { value: state.jar.get(name) } : undefined),
    set: (name: string, value: string) => void state.jar.set(name, value),
    delete: (name: string) => void state.jar.delete(name),
  }),
}));

import { CLIENT_IP_HEADER, parseClientIp } from "@/lib/api/client-ip";
import { login, refreshAccessToken, resetRefreshStateForTests } from "@/lib/auth/server";
import { GET } from "@/app/api/bff/[...path]/route.web";

const fetchMock = vi.fn();

/** The headers of the n-th (0-based) request that reached the "backend". */
function sentHeaders(call = 0): Headers {
  const init = fetchMock.mock.calls[call]?.[1] as RequestInit;
  return new Headers(init.headers);
}

function okJson(data: unknown): Response {
  return Response.json({ success: true, data });
}

beforeEach(() => {
  state.incoming = new Headers();
  state.jar.clear();
  resetRefreshStateForTests();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("parseClientIp", () => {
  it.each(["203.0.113.7", " 198.51.100.1 ", "2001:db8::1", "::ffff:192.0.2.1"])(
    "accepts %s",
    (value) => {
      expect(parseClientIp(value)).toBe(value.trim());
    },
  );

  it.each([null, undefined, "", "unknown", "203.0.113.7, 10.0.0.1", "999.1.1.1", "[2001:db8::1]", "1.2.3.4:443"])(
    "rejects %s",
    (value) => {
      expect(parseClientIp(value)).toBeNull();
    },
  );
});

describe("client IP forwarding to Django", () => {
  it("BFF proxy forwards the gateway-set client IP", async () => {
    state.jar.set("baraq_access", "access-token");
    fetchMock.mockResolvedValue(okJson([]));
    const request = new NextRequest("https://web.baraqapp.com/api/bff/subjects", {
      headers: { [CLIENT_IP_HEADER]: "203.0.113.7" },
    });
    state.incoming = request.headers;

    const response = await GET(request, { params: Promise.resolve({ path: ["subjects"] }) });

    expect(response.status).toBe(200);
    expect(sentHeaders().get(CLIENT_IP_HEADER)).toBe("203.0.113.7");
  });

  it("BFF proxy drops an invalid value and never derives one from X-Forwarded-For", async () => {
    state.jar.set("baraq_access", "access-token");
    fetchMock.mockResolvedValue(okJson([]));
    const request = new NextRequest("https://web.baraqapp.com/api/bff/subjects", {
      headers: { [CLIENT_IP_HEADER]: "not-an-ip", "X-Forwarded-For": "198.51.100.9" },
    });
    state.incoming = request.headers;

    await GET(request, { params: Promise.resolve({ path: ["subjects"] }) });

    expect(sentHeaders().has(CLIENT_IP_HEADER)).toBe(false);
    expect(sentHeaders().has("X-Forwarded-For")).toBe(false);
  });

  it("login forwards it", async () => {
    state.incoming = new Headers({ [CLIENT_IP_HEADER]: "2001:db8::1" });
    fetchMock.mockResolvedValue(okJson({ access: "a", refresh: "r", user: { id: 1 } }));

    await expect(login("s@example.com", "pw")).resolves.toMatchObject({ ok: true });

    expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/\/api\/v1\/auth\/login\/$/);
    expect(sentHeaders().get(CLIENT_IP_HEADER)).toBe("2001:db8::1");
  });

  it("refresh forwards it", async () => {
    state.incoming = new Headers({ [CLIENT_IP_HEADER]: "203.0.113.8" });
    state.jar.set("baraq_refresh", "refresh-token");
    fetchMock.mockResolvedValue(okJson({ access: "new-access", refresh: "new-refresh" }));

    await expect(refreshAccessToken()).resolves.toBe("new-access");

    expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/\/api\/v1\/auth\/refresh\/$/);
    expect(sentHeaders().get(CLIENT_IP_HEADER)).toBe("203.0.113.8");
  });

  it("sends no client IP when the incoming request has none", async () => {
    state.jar.set("baraq_refresh", "refresh-token");
    fetchMock.mockResolvedValue(okJson({ access: "new-access", refresh: "new-refresh" }));

    await refreshAccessToken();

    expect(sentHeaders().has(CLIENT_IP_HEADER)).toBe(false);
  });

  it("drops an invalid value on login", async () => {
    state.incoming = new Headers({ [CLIENT_IP_HEADER]: "203.0.113.7, 10.0.0.1" });
    fetchMock.mockResolvedValue(okJson({ access: "a", refresh: "r", user: {} }));

    await login("s@example.com", "pw");

    expect(sentHeaders().has(CLIENT_IP_HEADER)).toBe(false);
  });
});

describe("BFF on a throttled refresh", () => {
  it("answers 429 with the upstream Retry-After and keeps the session cookies", async () => {
    state.jar.set("baraq_refresh", "refresh-token");
    fetchMock.mockResolvedValue(
      Response.json({ success: false, code: "rate_limited" }, { status: 429, headers: { "Retry-After": "17" } }),
    );
    const request = new NextRequest("https://web.baraqapp.com/api/bff/subjects");

    const response = await GET(request, { params: Promise.resolve({ path: ["subjects"] }) });

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("17");
    expect(await response.json()).toMatchObject({ code: "rate_limited" });
    expect(state.jar.get("baraq_refresh")).toBe("refresh-token");
    // Only the refresh was attempted; the proxied call was not sent unauthenticated.
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
