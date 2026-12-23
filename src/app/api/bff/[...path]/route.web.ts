import { NextResponse, type NextRequest } from "next/server";
import {
  BackendResponseError,
  backendFetch,
  backendUrl,
  logBackendFailure,
} from "@/lib/api/backend";
import { serverEnv } from "@/config/env";
import { NO_STORE_HEADERS } from "@/lib/http/no-store";
import { BodyTooLargeError, readBodyViaDisk } from "@/lib/http/spool-body";
import { endpoints } from "@/lib/api/endpoints";
import { sanitizeRequestId } from "@/lib/api/errors";
import {
  getAccessToken,
  refreshAccessToken,
  clearAuthCookies,
  validateMutationCsrf,
} from "@/lib/auth/server";

/**
 * The Backend-For-Frontend proxy. This is the ONLY place browser code's
 * requests reach the real Django backend — the browser never calls
 * `BACKEND_API_URL` directly (see docs/AUTH_SECURITY.md for why: the
 * backend's CORS allowlist doesn't include this app's origin today, and even
 * if it did, keeping tokens server-side is the safer default).
 *
 * Responsibilities:
 *  - Reconstruct the backend path + query string from the catch-all segments.
 *  - Attach `Authorization: Bearer <access>` from the HttpOnly cookie.
 *  - Validate the double-submit CSRF token on mutating methods.
 *  - On a 401 from upstream, refresh once (single-flight, see lib/auth/server.ts)
 *    and retry exactly once before giving up and clearing the session.
 *  - Forward `X-Request-ID` both ways for end-to-end correlation.
 *  - Forward the gateway-set client IP (done by `backendFetch`, see
 *    lib/api/client-ip.ts) so Django throttles per learner, not per BFF.
 */

const MUTATING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);
const NULL_BODY_STATUSES = new Set([204, 205, 304]);

/**
 * An upload is received in full before it is forwarded, so the forward itself
 * is fast; Django still has to store and fingerprint up to 50MB. The default
 * JSON timeout (BACKEND_API_TIMEOUT_MS, 20s) is kept for everything else.
 */
const UPLOAD_UPSTREAM_TIMEOUT_MS = 120_000;

/**
 * An error the BFF itself produced. It carries the caller's request id (in the
 * body and as `X-Request-ID`) so a student can quote it to support even when
 * the failure never reached Django.
 */
function jsonError(
  body: Record<string, unknown>,
  status: number,
  requestId?: string,
): NextResponse {
  const headers = new Headers(NO_STORE_HEADERS);
  if (requestId) headers.set("X-Request-ID", requestId);
  return NextResponse.json(requestId ? { ...body, request_id: requestId } : body, {
    status,
    headers,
  });
}

/** An upstream failure the browser may retry; a throttled refresh keeps its Retry-After. */
function upstreamError(
  error: unknown,
  status: number,
  code: string,
  requestId?: string,
): NextResponse {
  const response = jsonError(
    { success: false, message: "Upstream service is temporarily unavailable", code },
    status,
    requestId,
  );
  if (error instanceof BackendResponseError && error.retryAfter) {
    response.headers.set("Retry-After", error.retryAfter);
  }
  return response;
}

function buildTargetPath(segments: string[], search: string): string {
  if (segments.some((segment) => segment === ".." || segment.includes("\\"))) {
    throw new Error("Invalid path segment");
  }
  // `skipTrailingSlashRedirect` (next.config.ts) means Next.js hands this
  // route `/api/bff/subjects/` as `["subjects", ""]` rather than 308-ing the
  // browser first. Dropping empty segments keeps both browser-facing forms
  // collapsing to one canonical Django path instead of emitting `/subjects//`.
  const joined = segments.filter(Boolean).join("/");
  const withSlash = joined.length > 0 ? `/${joined}/` : "/";
  return search ? `${withSlash}?${search}` : withSlash;
}

async function forward(
  request: NextRequest,
  targetPath: string,
  accessToken: string | undefined,
  body: ArrayBuffer | undefined,
  timeoutMs?: number,
): Promise<Response> {
  const headers = new Headers();
  const incomingContentType = request.headers.get("content-type");
  if (incomingContentType) headers.set("Content-Type", incomingContentType);

  const requestId = sanitizeRequestId(request.headers.get("x-request-id"));
  if (requestId) headers.set("X-Request-ID", requestId);
  const acceptLanguage = request.headers.get("accept-language");
  if (acceptLanguage) headers.set("Accept-Language", acceptLanguage);

  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);

  return backendFetch(targetPath, {
    method: request.method,
    headers,
    body: body && body.byteLength > 0 ? body : undefined,
    timeoutMs,
  });
}

async function handle(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  const { path } = await context.params;
  const callerRequestId = sanitizeRequestId(request.headers.get("x-request-id"));
  const fail = (payload: Record<string, unknown>, status: number) =>
    jsonError(payload, status, callerRequestId);
  let targetPath: string;
  try {
    targetPath = buildTargetPath(path ?? [], request.nextUrl.searchParams.toString());
    // Validate the relative path before auth/refresh work. backendUrl always
    // anchors it to the trusted configured service and rejects absolute,
    // protocol-relative, traversal, encoded-slash and malformed inputs.
    backendUrl(targetPath);
  } catch {
    return fail(
      { success: false, message: "Invalid request path", code: "invalid_path" },
      400,
    );
  }

  const isMutating = MUTATING_METHODS.has(request.method);
  if (isMutating) {
    const csrfOk = await validateMutationCsrf(request);
    if (!csrfOk) {
      return fail(
        { success: false, message: "CSRF validation failed", code: "csrf_invalid" },
        403,
      );
    }
  }

  // Reject oversized bodies before reading them. Checked twice: the declared
  // Content-Length (cheap, catches almost every real client) and the bytes
  // actually received (catches a missing/lying Content-Length header).
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > serverEnv.BFF_MAX_BODY_BYTES) {
    return fail(
      { success: false, message: "Request body too large", code: "payload_too_large" },
      413,
    );
  }

  const isUpload = (request.headers.get("content-type") ?? "").startsWith("multipart/form-data");
  let body: ArrayBuffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    try {
      body = isUpload
        ? await readBodyViaDisk(request.body, serverEnv.BFF_MAX_BODY_BYTES)
        : await request.arrayBuffer();
    } catch (error) {
      if (!(error instanceof BodyTooLargeError)) throw error;
      return fail(
        { success: false, message: "Request body too large", code: "payload_too_large" },
        413,
      );
    }
  }
  const upstreamTimeoutMs = isUpload ? UPLOAD_UPSTREAM_TIMEOUT_MS : undefined;

  if (body && body.byteLength > serverEnv.BFF_MAX_BODY_BYTES) {
    return fail(
      { success: false, message: "Request body too large", code: "payload_too_large" },
      413,
    );
  }

  const startedAt = Date.now();
  const requestId = callerRequestId;
  let accessToken = await getAccessToken();
  try {
    if (!accessToken) {
      accessToken = (await refreshAccessToken()) ?? undefined;
    }
  } catch (error) {
    const { status, code } = logBackendFailure(
      `bff/${(path ?? []).join("/")}/refresh`,
      error,
      startedAt,
      requestId,
    );
    return upstreamError(error, status, code, callerRequestId);
  }

  let upstream: Response;
  try {
    upstream = await forward(request, targetPath, accessToken, body, upstreamTimeoutMs);

    if (upstream.status === 401 && accessToken) {
      const renewed = await refreshAccessToken();
      if (renewed) {
        upstream = await forward(request, targetPath, renewed, body, upstreamTimeoutMs);
      }
    }
  } catch (error) {
    const { status, code } = logBackendFailure(
      `bff/${(path ?? []).join("/")}`,
      error,
      startedAt,
      requestId,
    );
    return upstreamError(error, status, code, callerRequestId);
  }

  if (upstream.status === 401) {
    await clearAuthCookies();
  }

  // A 3xx from Django should never happen for a well-formed proxied request
  // (see buildTargetPath, which already normalizes the trailing slash), but
  // relaying one raw to the browser as-is would surface a broken redirect
  // response instead of a usable API error. Fail closed with a clear 502.
  if (upstream.status >= 300 && upstream.status < 400) {
    console.error("[bff] unexpected upstream redirect", {
      operation: request.method,
      upstreamPath: `/${(path ?? []).join("/")}/`,
      status: upstream.status,
      requestId: callerRequestId,
    });
    return fail(
      { success: false, message: "Upstream service error", code: "upstream_redirect" },
      502,
    );
  }

  // Account deletion invalidates every backend token. Remove the browser's
  // HttpOnly tokens in the same response so the deleted session disappears
  // immediately rather than waiting for a later 401/refresh attempt.
  if (request.method === "DELETE" && targetPath === endpoints.users.me && upstream.ok) {
    await clearAuthCookies();
  }

  const responseHeaders = new Headers(NO_STORE_HEADERS);
  const contentType = upstream.headers.get("content-type");
  if (contentType) responseHeaders.set("Content-Type", contentType);
  const upstreamRequestId = upstream.headers.get("x-request-id");
  if (upstreamRequestId) responseHeaders.set("X-Request-ID", upstreamRequestId);
  const retryAfter = upstream.headers.get("retry-after");
  if (retryAfter) responseHeaders.set("Retry-After", retryAfter);

  // A 204/205/304 must have a null body: handing the Response constructor even
  // an empty buffer throws, which turned every successful DELETE (Django
  // answers 204) into a 500 for the student although the delete had happened.
  if (NULL_BODY_STATUSES.has(upstream.status)) {
    return new NextResponse(null, { status: upstream.status, headers: responseHeaders });
  }
  const responseBody = await upstream.arrayBuffer();
  return new NextResponse(responseBody, { status: upstream.status, headers: responseHeaders });
}

export async function GET(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handle(request, context);
}
export async function POST(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handle(request, context);
}
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return handle(request, context);
}
export async function PUT(request: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  return handle(request, context);
}
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return handle(request, context);
}
