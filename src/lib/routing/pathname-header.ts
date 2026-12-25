import type { NextRequest } from "next/server";

/**
 * Request header `src/proxy.ts` sets on every routed request: the original,
 * locale-prefixed pathname (`/ar/library/12`). Read by `[locale]/layout.tsx`
 * `generateMetadata` to pick per-route title/description from the route
 * registry. Always overwritten by the proxy, never trusted from the client.
 */
export const PATHNAME_HEADER = "x-pathname";

/**
 * Copies the incoming request headers with `x-pathname` set to the request's
 * own pathname. Any client-supplied value is overwritten. Kept separate from
 * `proxy.ts` (which imports next-intl's middleware) so it is unit testable.
 */
export function withPathnameHeader(request: Pick<NextRequest, "headers" | "nextUrl">): Headers {
  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, request.nextUrl.pathname);
  return headers;
}
