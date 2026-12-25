"use client";

import { createRequestId } from "@/lib/utils/request-id";
import { APP_DEFAULTS } from "@/config/constants";
import { ensureCsrfToken, withCsrfToken } from "./csrf";
import type { ErrorEnvelope, SuccessEnvelope } from "./envelope";
import { ApiError, fromErrorEnvelope, fromNetworkError } from "./errors";

/**
 * Client-side fetch wrapper. Never talks to the backend directly — every call
 * goes through `/api/bff/*` (see `app/api/bff/[...path]/route.ts`), which
 * injects the `Authorization` header from an HttpOnly cookie server-side.
 * Mirrors the mobile app's `apiClient.ts` behavior (transient-GET retry,
 * request-id correlation) adapted to the BFF architecture.
 */

/** Re-exported for callers that only need the token (e.g. `uploadWithProgress`). */
export { ensureCsrfToken };

const MUTATING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);

function isTransientTransportError(error: unknown, status: number | undefined): boolean {
  if (status === 502 || status === 503 || status === 504) return true;
  return error instanceof TypeError; // fetch network failure
}

export interface RequestOptions {
  params?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
  timeoutMs?: number;
  /** Internal: used for the one-shot transient-GET retry. */
  _isRetry?: boolean;
}

function buildQuery(params?: RequestOptions["params"]): string {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

/**
 * One HTTP exchange with the API: `/api/bff/<path>` on this origin. The BFF
 * adds the Bearer token from its HttpOnly cookie, so the browser only proves
 * the request is its own (double-submit CSRF token on mutations).
 */
async function send(
  method: string,
  normalizedPath: string,
  query: string,
  init: { headers: Headers; body?: BodyInit; signal?: AbortSignal },
): Promise<Response> {
  if (MUTATING_METHODS.has(method)) {
    await withCsrfToken(init.headers);
  }
  return fetch(`/api/bff/${normalizedPath}${query}`, {
    method,
    headers: init.headers,
    body: init.body,
    credentials: "same-origin",
    signal: init.signal,
  });
}

async function request<T>(
  method: string,
  path: string,
  body: unknown,
  options: RequestOptions = {},
): Promise<T> {
  // Strip both leading and trailing slashes: `endpoints.ts` paths are
  // written with a trailing slash for Django's benefit (APPEND_SLASH), but
  // a `/api/bff/...` URL that itself ends in `/` doesn't match this route's
  // canonical (non-trailing-slash) form, so Next.js's own redirect handling
  // 308s it before the route handler runs. The trailing slash Django wants
  // is re-added downstream by `buildTargetPath` in the BFF route handler.
  const normalizedPath = path.replace(/^\/+/, "").replace(/\/+$/, "");
  const query = buildQuery(options.params);

  const headers = new Headers();
  headers.set("X-Request-ID", createRequestId());

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  let requestBody: BodyInit | undefined;
  if (body !== undefined && body !== null) {
    if (isFormData) {
      requestBody = body as FormData;
    } else {
      headers.set("Content-Type", "application/json");
      requestBody = JSON.stringify(body);
    }
  }

  const timeoutSignal = AbortSignal.timeout(options.timeoutMs ?? APP_DEFAULTS.requestTimeoutMs);
  const signal = options.signal ? AbortSignal.any([options.signal, timeoutSignal]) : timeoutSignal;

  let response: Response;
  try {
    response = await send(method, normalizedPath, query, { headers, body: requestBody, signal });
  } catch (error) {
    if (method === "GET" && !options._isRetry && isTransientTransportError(error, undefined)) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      return request<T>(method, path, body, { ...options, _isRetry: true });
    }
    throw fromNetworkError(error, headers.get("X-Request-ID") ?? undefined);
  }

  if (!response.ok) {
    if (
      method === "GET" &&
      !options._isRetry &&
      isTransientTransportError(undefined, response.status)
    ) {
      await new Promise((resolve) => setTimeout(resolve, 350));
      return request<T>(method, path, body, { ...options, _isRetry: true });
    }

    const envelope = (await response.json().catch(() => null)) as ErrorEnvelope | null;
    throw fromErrorEnvelope(envelope, response.status, response.headers);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const envelope = (await response.json()) as SuccessEnvelope<T>;
  return envelope.data;
}

/**
 * JSON POST to a same-origin Next route handler (the `/api/auth/*` routes,
 * which live outside the `/api/bff/*` proxy). Uses the same CSRF proof and
 * the same `ApiError` normalization as `apiClient`, so auth forms branch on
 * real `code` / `fieldErrors` / `backendCode` values instead of bare Errors.
 */
export async function postJson<T>(url: string, body: unknown): Promise<T> {
  const headers = await withCsrfToken(new Headers({ "Content-Type": "application/json" }));
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      credentials: "same-origin",
      headers,
      body: JSON.stringify(body),
    });
  } catch (error) {
    throw fromNetworkError(error);
  }

  if (!response.ok) {
    const envelope = (await response.json().catch(() => null)) as ErrorEnvelope | null;
    throw fromErrorEnvelope(envelope, response.status, response.headers);
  }

  const envelope = (await response.json()) as SuccessEnvelope<T>;
  return envelope.data;
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => request<T>("GET", path, undefined, options),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("POST", path, body, options),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PATCH", path, body, options),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PUT", path, body, options),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>("DELETE", path, undefined, options),
};

/**
 * Fetches a paginated list and returns the DRF-style envelope's `meta`
 * alongside the items, for callers that need `count`/`next`/`previous`.
 */
export async function requestPaginated<T>(
  path: string,
  options?: RequestOptions,
): Promise<{ items: T[]; count: number; next: string | null; previous: string | null }> {
  const normalizedPath = path.replace(/^\/+/, "").replace(/\/+$/, "");
  const headers = new Headers({ "X-Request-ID": createRequestId() });

  let response: Response;
  try {
    response = await send("GET", normalizedPath, buildQuery(options?.params), { headers });
  } catch (error) {
    throw fromNetworkError(error, headers.get("X-Request-ID") ?? undefined);
  }
  if (!response.ok) {
    const envelope = (await response.json().catch(() => null)) as ErrorEnvelope | null;
    throw fromErrorEnvelope(envelope, response.status, response.headers);
  }
  const envelope = (await response.json()) as SuccessEnvelope<T[]>;
  const meta = envelope.meta as
    { count: number; next: string | null; previous: string | null } | undefined;
  return {
    items: envelope.data,
    count: meta?.count ?? envelope.data.length,
    next: meta?.next ?? null,
    previous: meta?.previous ?? null,
  };
}

export { ApiError };
