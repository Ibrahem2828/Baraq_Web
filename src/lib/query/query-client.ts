import { MutationCache, QueryCache, QueryClient, isServer } from "@tanstack/react-query";
import { APP_DEFAULTS } from "@/config/constants";
import { ApiError } from "@/lib/api/errors";
import { redirectToLoginOnce } from "@/lib/api/session-expiry";

/** Failures a second identical request cannot fix: never retry these. */
const NON_RETRYABLE_CODES = new Set([
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "VALIDATION",
  "CONFLICT",
  "PAYLOAD_TOO_LARGE",
  "RATE_LIMIT",
  "SUBSCRIPTION_LIMIT",
]);

export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (error instanceof ApiError && NON_RETRYABLE_CODES.has(error.code)) return false;
  return failureCount < 1;
}

/**
 * The BFF already tried one refresh before answering 401 (and cleared the
 * cookies), so a 401 that reaches the browser means the session is over. Go
 * to login once, carrying the current path (never the query string).
 */
function handleSessionExpired(error: unknown): void {
  if (isServer) return;
  if (!(error instanceof ApiError) || error.code !== "UNAUTHORIZED" || error.status !== 401) return;
  redirectToLoginOnce(window.location.pathname, (href) => window.location.assign(href));
}

function makeQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleSessionExpired }),
    mutationCache: new MutationCache({ onError: handleSessionExpired }),
    defaultOptions: {
      queries: {
        staleTime: APP_DEFAULTS.queryStaleTimeMs,
        retry: shouldRetryQuery,
        refetchOnWindowFocus: false,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/** SSR-safe QueryClient factory: a fresh client per request on the server, one singleton in the browser. */
export function getQueryClient(): QueryClient {
  if (isServer) {
    return makeQueryClient();
  }
  if (!browserQueryClient) {
    browserQueryClient = makeQueryClient();
  }
  return browserQueryClient;
}
