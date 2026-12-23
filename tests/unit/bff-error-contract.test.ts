import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { backendFetch, clearAuthCookies, logBackendFailure } = vi.hoisted(() => ({
  backendFetch: vi.fn(),
  clearAuthCookies: vi.fn(),
  logBackendFailure: vi.fn(),
}));

vi.mock("@/lib/api/backend", () => ({
  BackendResponseError: class BackendResponseError extends Error {
    constructor(
      public upstreamStatus: number,
      public retryAfter: string | null = null,
    ) {
      super("x");
    }
  },
  backendFetch,
  backendUrl: (path: string) => `http://backend:8000/api/v1${path}`,
  logBackendFailure,
}));
vi.mock("@/lib/auth/server", () => ({
  getAccessToken: vi.fn().mockResolvedValue("test-access-token"),
  refreshAccessToken: vi.fn().mockResolvedValue(null),
  clearAuthCookies,
  validateMutationCsrf: vi.fn().mockResolvedValue(true),
}));

function request(method: string, path: string, headers: Record<string, string> = {}) {
  return new NextRequest(`https://web.baraqapp.com/api/bff/${path}`, {
    method,
    headers: { origin: "https://web.baraqapp.com", host: "web.baraqapp.com", ...headers },
  });
}

describe("BFF error contract", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    logBackendFailure.mockReturnValue({ status: 502, code: "upstream_unreachable" });
  });

  it("relays a successful 204 (Django DELETE) as a 204 with no body instead of a 500", async () => {
    backendFetch.mockResolvedValue(new Response(null, { status: 204 }));
    const { DELETE } = await import("@/app/api/bff/[...path]/route.web");
    const response = await DELETE(request("DELETE", "mistakes/10"), {
      params: Promise.resolve({ path: ["mistakes", "10"] }),
    });
    expect(response.status).toBe(204);
    expect(await response.text()).toBe("");
  });

  it("answers an unreachable backend with a generic envelope that carries the caller's request id", async () => {
    backendFetch.mockRejectedValue(new TypeError("connect ECONNREFUSED 10.0.0.5:5432 /srv/app/db.py"));
    const { GET } = await import("@/app/api/bff/[...path]/route.web");
    const response = await GET(request("GET", "mistakes", { "x-request-id": "web-abc-123" }), {
      params: Promise.resolve({ path: ["mistakes"] }),
    });
    expect(response.status).toBe(502);
    expect(response.headers.get("x-request-id")).toBe("web-abc-123");
    const body = await response.json();
    expect(body).toMatchObject({ success: false, code: "upstream_unreachable", request_id: "web-abc-123" });
    expect(JSON.stringify(body)).not.toContain("ECONNREFUSED");
    expect(JSON.stringify(body)).not.toContain("db.py");
  });

  it("drops a request id that is not a plain token rather than echoing it", async () => {
    backendFetch.mockRejectedValue(new TypeError("boom"));
    const { GET } = await import("@/app/api/bff/[...path]/route.web");
    const response = await GET(request("GET", "mistakes", { "x-request-id": "<script>alert(1)</script>" }), {
      params: Promise.resolve({ path: ["mistakes"] }),
    });
    const body = await response.json();
    expect(body.request_id).toBeUndefined();
    expect(response.headers.get("x-request-id")).toBeNull();
  });

  it("passes the upstream Retry-After and status of a throttled response through", async () => {
    backendFetch.mockResolvedValue(
      Response.json({ success: false, code: "throttled" }, { status: 429, headers: { "retry-after": "17" } }),
    );
    const { GET } = await import("@/app/api/bff/[...path]/route.web");
    const response = await GET(request("GET", "mistakes"), {
      params: Promise.resolve({ path: ["mistakes"] }),
    });
    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("17");
  });

  it("clears the session cookies when the backend says 401 even after a refresh attempt", async () => {
    backendFetch.mockResolvedValue(Response.json({ success: false }, { status: 401 }));
    const { GET } = await import("@/app/api/bff/[...path]/route.web");
    const response = await GET(request("GET", "mistakes"), {
      params: Promise.resolve({ path: ["mistakes"] }),
    });
    expect(response.status).toBe(401);
    expect(clearAuthCookies).toHaveBeenCalled();
  });
});
