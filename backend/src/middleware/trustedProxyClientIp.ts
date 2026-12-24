import type { RequestHandler } from "express";
import { timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";

export const PROXY_SECRET_HEADER = "x-proxy-secret";
export const PROXY_CLIENT_IP_HEADER = "x-proxy-client-ip";

const MIN_SECRET_LENGTH = 32;

// Requests whose proxy secret matched. A WeakSet keeps the verdict off the
// request object, where a later middleware could copy or spoof it.
const verifiedProxyRequests = new WeakSet<object>();

/**
 * True when this request came through the trusted edge proxy, which forwards
 * from a first-party page origin. Only the secret proves it; Host, Origin and
 * X-Forwarded-* are client-controlled.
 */
export function isVerifiedProxyRequest(req: object): boolean {
  return verifiedProxyRequests.has(req);
}

function secretMatches(
  expected: string,
  supplied: string | undefined,
): boolean {
  if (supplied === undefined) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(supplied);
  // timingSafeEqual throws on unequal lengths, so compare lengths first.
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Lets a trusted edge proxy (the Cloudflare Pages Function in front of the
 * Diamond Dogs API) tell us the real visitor address. Without it every
 * visitor shares the proxy's egress address, and the per-IP login and invite
 * limiters throttle the whole clan together.
 *
 * Express reads `req.ip` from the rightmost X-Forwarded-For entry (trust
 * proxy 1), so a verified claim replaces that header with the visitor's
 * address. With no secret configured this is a no-op: an unauthenticated
 * header must never let a direct caller pick its own rate-limit bucket.
 */
export function trustedProxyClientIp(
  secret: string | undefined,
): RequestHandler {
  if (secret !== undefined && secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `PROXY_SHARED_SECRET must be at least ${MIN_SECRET_LENGTH} characters`,
    );
  }
  // HTTP strips whitespace around header values, so a secret pasted with a
  // trailing newline could never match and every request would go unverified.
  if (secret !== undefined && secret !== secret.trim()) {
    throw new Error(
      "PROXY_SHARED_SECRET must not start or end with whitespace",
    );
  }

  return (req, _res, next) => {
    const suppliedSecret = req.headers[PROXY_SECRET_HEADER];
    const claimedIp = req.headers[PROXY_CLIENT_IP_HEADER];
    // Strip both on every request so route handlers and logs never see them.
    delete req.headers[PROXY_SECRET_HEADER];
    delete req.headers[PROXY_CLIENT_IP_HEADER];

    if (
      secret !== undefined &&
      typeof suppliedSecret === "string" &&
      typeof claimedIp === "string" &&
      secretMatches(secret, suppliedSecret) &&
      isIP(claimedIp) !== 0
    ) {
      req.headers["x-forwarded-for"] = claimedIp;
      verifiedProxyRequests.add(req);
    }
    next();
  };
}
