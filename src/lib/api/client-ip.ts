import "server-only";
import { headers } from "next/headers";
import { isIP } from "node:net";

/**
 * The real client address, as the gateway saw it.
 *
 * Every call this app makes to Django leaves from the web container, so
 * without help Django sees one address for every learner and its per-IP
 * throttles put them all in a single bucket. Caddy stamps the peer address
 * into this header on every request to the web container (overwriting
 * anything the client sent); Django believes it only from a private hop
 * (`CLIENT_IP_HEADER` + `apps/common/client_ip.py` in the backend).
 *
 * Only this header is read. `X-Forwarded-For` is never used: a client sets it.
 */
export const CLIENT_IP_HEADER = "X-Baraq-Client-IP";

/** The value as a bare IPv4/IPv6 address, or null when it is anything else. */
export function parseClientIp(value: string | null | undefined): string | null {
  const candidate = value?.trim();
  if (!candidate || isIP(candidate) === 0) return null;
  return candidate;
}

/**
 * The gateway-set client IP of the request being handled, or null when there
 * is none, it is not a valid address, or this runs outside a request.
 */
export async function incomingClientIp(): Promise<string | null> {
  try {
    return parseClientIp((await headers()).get(CLIENT_IP_HEADER));
  } catch {
    return null;
  }
}
