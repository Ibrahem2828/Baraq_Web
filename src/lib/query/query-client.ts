import { QueryClient, isServer } from "@tanstack/react-query";
import { APP_DEFAULTS } from "@/config/constants";
import { ApiError } from "@/lib/api/errors";

function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: APP_DEFAULTS.queryStaleTimeMs,
        // One retry, except where a second attempt cannot help or costs the
        // reader real time. UNAUTHORIZED and VALIDATION are settled answers.
        // TIMEOUT is the expensive one: the request already spent the full
        // `requestTimeoutMs` (20s) waiting, so retrying doubles the stare at
        // an unchanged spinner to ~41s before the error state finally
        // appears -- measured against a backend that accepts the connection
        // and never answers, which is what a stalled mobile connection looks
        // like from here. A refused or dropped connection fails in
        // milliseconds and is still worth one retry.
        retry: (failureCount, error) => {
          if (
            error instanceof ApiError &&
            (error.code === "UNAUTHORIZED" ||
              error.code === "VALIDATION" ||
              error.code === "TIMEOUT")
          ) {
            return false;
          }
          return failureCount < 1;
        },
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
