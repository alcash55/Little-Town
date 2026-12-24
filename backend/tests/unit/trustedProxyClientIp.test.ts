/**
 * The Diamond Dogs frontend lives on Cloudflare Pages and proxies /api/* to
 * Render. Behind that proxy every visitor arrives from Cloudflare's egress
 * address, so the per-IP login limiter (10 per 15 minutes) would lock the
 * whole clan out together. The proxy forwards the visitor's address in a
 * header guarded by a shared secret; these tests pin when that header counts.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import express from "express";
import type { Server } from "node:http";
import {
  PROXY_CLIENT_IP_HEADER,
  PROXY_SECRET_HEADER,
  trustedProxyClientIp,
} from "../../src/middleware/trustedProxyClientIp.js";

const SECRET = "s".repeat(32);
// What Render's load balancer appends: the proxy's own egress address.
const PROXY_EGRESS = "198.51.100.9";
const VISITOR = "203.0.113.7";

function listen(
  secret: string | undefined
): Promise<{ url: string; server: Server }> {
  const app = express();
  app.set("trust proxy", 1);
  app.use(trustedProxyClientIp(secret));
  app.get("/ip", (req, res) =>
    res.json({
      ip: req.ip,
      leaked: [PROXY_SECRET_HEADER, PROXY_CLIENT_IP_HEADER].filter(
        (name) => req.headers[name] !== undefined
      ),
    })
  );
  const server = app.listen(0, "127.0.0.1");
  return new Promise((resolve) =>
    server.once("listening", () => {
      const address = server.address();
      if (!address || typeof address === "string")
        throw new Error("Missing test port");
      resolve({ url: `http://127.0.0.1:${address.port}`, server });
    })
  );
}

async function ipSeenBy(
  url: string,
  headers: Record<string, string>
): Promise<{ ip: string; leaked: string[] }> {
  const res = await fetch(`${url}/ip`, {
    headers: { "x-forwarded-for": PROXY_EGRESS, ...headers },
  });
  return (await res.json()) as { ip: string; leaked: string[] };
}

describe("trustedProxyClientIp", () => {
  let configured: { url: string; server: Server };
  let unconfigured: { url: string; server: Server };
  beforeAll(async () => {
    configured = await listen(SECRET);
    unconfigured = await listen(undefined);
  });
  afterAll(async () => {
    for (const { server } of [configured, unconfigured])
      await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  test("matching secret: req.ip becomes the visitor's address", async () => {
    const seen = await ipSeenBy(configured.url, {
      [PROXY_SECRET_HEADER]: SECRET,
      [PROXY_CLIENT_IP_HEADER]: VISITOR,
    });
    expect(seen.ip).toBe(VISITOR);
  });

  test("the secret and client-IP headers never reach route handlers", async () => {
    const seen = await ipSeenBy(configured.url, {
      [PROXY_SECRET_HEADER]: SECRET,
      [PROXY_CLIENT_IP_HEADER]: VISITOR,
    });
    expect(seen.leaked).toEqual([]);
  });

  test("wrong secret: the claimed address is ignored", async () => {
    const seen = await ipSeenBy(configured.url, {
      [PROXY_SECRET_HEADER]: "x".repeat(32),
      [PROXY_CLIENT_IP_HEADER]: VISITOR,
    });
    expect(seen.ip).toBe(PROXY_EGRESS);
  });

  test("no secret header: the claimed address is ignored", async () => {
    const seen = await ipSeenBy(configured.url, {
      [PROXY_CLIENT_IP_HEADER]: VISITOR,
    });
    expect(seen.ip).toBe(PROXY_EGRESS);
  });

  test("secret of a different length is rejected without throwing", async () => {
    const seen = await ipSeenBy(configured.url, {
      [PROXY_SECRET_HEADER]: "short",
      [PROXY_CLIENT_IP_HEADER]: VISITOR,
    });
    expect(seen.ip).toBe(PROXY_EGRESS);
  });

  test.each(["not-an-ip", "1.2.3.4, 5.6.7.8", ""])(
    "matching secret but invalid address %j: falls back to the connection address",
    async (claimed) => {
      const seen = await ipSeenBy(configured.url, {
        [PROXY_SECRET_HEADER]: SECRET,
        [PROXY_CLIENT_IP_HEADER]: claimed,
      });
      expect(seen.ip).toBe(PROXY_EGRESS);
    }
  );

  test("no secret configured: headers are ignored, so a direct caller cannot pick its own address", async () => {
    const seen = await ipSeenBy(unconfigured.url, {
      [PROXY_SECRET_HEADER]: SECRET,
      [PROXY_CLIENT_IP_HEADER]: VISITOR,
    });
    expect(seen.ip).toBe(PROXY_EGRESS);
  });

  test("a secret with surrounding whitespace fails at startup", () => {
    const padded = `${"s".repeat(32)}\n`;
    expect(() => trustedProxyClientIp(padded)).toThrow("whitespace");
  });

  test("a secret shorter than 32 characters fails at startup", () => {
    expect(() => trustedProxyClientIp("too-short")).toThrow(/at least 32/);
  });
});
