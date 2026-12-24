/**
 * Diamond Dogs in API-only mode sits behind a Cloudflare Pages Function that
 * forwards /api/* to Render. The browser only talks to the Pages origin, so the
 * session cookie is first-party there and can be SameSite=Lax. The API learns
 * it is behind that proxy from the shared secret the Function sends, never from
 * a client-supplied Host or Origin.
 *
 * Every test sends real HTTP requests to an Express app wired the way index.ts
 * wires it: trustedProxyClientIp, then cors with the FRONTEND_URL allowlist,
 * then routes, then the real error handler.
 */
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  test,
} from "bun:test";
import cors from "cors";
import express from "express";
import type { Server } from "node:http";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import {
  PROXY_CLIENT_IP_HEADER,
  PROXY_SECRET_HEADER,
  trustedProxyClientIp,
} from "../../src/middleware/trustedProxyClientIp.js";
import {
  clearAuthCookie,
  getRequestToken,
  setAuthCookie,
} from "../../src/lib/session.js";

const SECRET = "s".repeat(32);
const PAGES_ORIGIN = "https://diamond-dogs-bingo.pages.dev";
const RENDER_HOST = "diamond-dogs-bingo.onrender.com";
const LITTLE_TOWN_FRONTEND = "https://littletown.gay";
const VISITOR = "203.0.113.7";

const LAX = "authToken=test-token; Path=/; HttpOnly; Secure; SameSite=Lax";
const NONE = "authToken=test-token; Path=/; HttpOnly; Secure; SameSite=None";
const CLEARED_LAX =
  "authToken=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax";
const CLEARED_NONE =
  "authToken=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=None";

const proxied = {
  [PROXY_SECRET_HEADER]: SECRET,
  [PROXY_CLIENT_IP_HEADER]: VISITOR,
};

const originalEnv = { ...process.env };
const servers: Server[] = [];

async function listen(options: {
  proxySecret: string | undefined;
  allowedOrigin: string;
}): Promise<{ url: string; writes: string[] }> {
  const writes: string[] = [];
  const app = express();
  app.set("trust proxy", 1);
  app.use(trustedProxyClientIp(options.proxySecret));
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || origin === options.allowedOrigin)
          return callback(null, true);
        callback(new Error(`CORS origin not allowed: ${origin}`));
      },
      credentials: true,
    }),
  );
  app.post("/api/auth/login", (_req, res) => {
    setAuthCookie(res, "test-token");
    res.sendStatus(200);
  });
  app.post("/api/auth/logout", (_req, res) => {
    clearAuthCookie(res);
    res.sendStatus(200);
  });
  // Stands in for any state-changing route behind `protect`.
  app.post("/api/admin/bingo", (req, res) => {
    if (!getRequestToken(req)) return res.sendStatus(401);
    writes.push(req.headers.origin ?? "none");
    res.sendStatus(201);
  });
  app.use(errorHandler);
  const server = app.listen(0, "127.0.0.1");
  servers.push(server);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("No port");
  return { url: `http://127.0.0.1:${address.port}`, writes };
}

let diamondDogs: Awaited<ReturnType<typeof listen>>;
let littleTown: Awaited<ReturnType<typeof listen>>;

beforeAll(async () => {
  diamondDogs = await listen({
    proxySecret: SECRET,
    allowedOrigin: PAGES_ORIGIN,
  });
  // Little Town sets no PROXY_SHARED_SECRET.
  littleTown = await listen({
    proxySecret: undefined,
    allowedOrigin: LITTLE_TOWN_FRONTEND,
  });
});
afterAll(() => {
  for (const server of servers) server.close();
});
afterEach(() => {
  for (const key of [
    "NODE_ENV",
    "AUTH_SAME_SITE_HOST",
    "FRONTEND_DIST_DIR",
    "FRONTEND_URL",
  ]) {
    if (originalEnv[key] === undefined) delete process.env[key];
    else process.env[key] = originalEnv[key];
  }
});

function apiOnlyEnv() {
  process.env.NODE_ENV = "production";
  delete process.env.AUTH_SAME_SITE_HOST;
  delete process.env.FRONTEND_DIST_DIR;
  process.env.FRONTEND_URL = PAGES_ORIGIN;
}

function post(
  base: string,
  path: string,
  headers: Record<string, string>,
): Promise<Response> {
  return fetch(`${base}${path}`, { method: "POST", headers });
}

describe("API-only Diamond Dogs behind the Pages proxy", () => {
  test("login and logout use Lax when the proxy secret verifies", async () => {
    apiOnlyEnv();
    const headers = { host: RENDER_HOST, origin: PAGES_ORIGIN, ...proxied };
    const login = await post(diamondDogs.url, "/api/auth/login", headers);
    expect(login.headers.get("set-cookie")).toBe(LAX);
    const logout = await post(diamondDogs.url, "/api/auth/logout", headers);
    expect(logout.headers.get("set-cookie")).toBe(CLEARED_LAX);
  });

  test("a direct caller without the secret keeps SameSite=None", async () => {
    apiOnlyEnv();
    const headers = { host: RENDER_HOST, origin: PAGES_ORIGIN };
    const login = await post(diamondDogs.url, "/api/auth/login", headers);
    expect(login.headers.get("set-cookie")).toBe(NONE);
    const logout = await post(diamondDogs.url, "/api/auth/logout", headers);
    expect(logout.headers.get("set-cookie")).toBe(CLEARED_NONE);
  });

  test("a wrong secret, a missing visitor address or a bad address do not verify", async () => {
    apiOnlyEnv();
    for (const proxyHeaders of [
      { ...proxied, [PROXY_SECRET_HEADER]: "x".repeat(32) },
      { [PROXY_SECRET_HEADER]: SECRET },
      { ...proxied, [PROXY_CLIENT_IP_HEADER]: "not-an-ip" },
    ]) {
      const res = await post(diamondDogs.url, "/api/auth/login", {
        host: RENDER_HOST,
        ...proxyHeaders,
      });
      expect(res.headers.get("set-cookie")).toBe(NONE);
    }
  });

  test("forwarded host and origin headers cannot buy Lax", async () => {
    apiOnlyEnv();
    const res = await post(diamondDogs.url, "/api/auth/login", {
      host: RENDER_HOST,
      origin: PAGES_ORIGIN,
      "x-forwarded-host": new URL(PAGES_ORIGIN).host,
    });
    expect(res.headers.get("set-cookie")).toBe(NONE);
  });
});

describe("Little Town is unchanged", () => {
  test("proxy headers do nothing without a configured secret", async () => {
    process.env.NODE_ENV = "production";
    process.env.AUTH_SAME_SITE_HOST = "api.littletown.gay";
    delete process.env.FRONTEND_DIST_DIR;
    process.env.FRONTEND_URL = LITTLE_TOWN_FRONTEND;
    const cases: Array<[string, string, string]> = [
      ["api.littletown.gay", "/api/auth/login", LAX],
      ["api.littletown.gay", "/api/auth/logout", CLEARED_LAX],
      ["little-town.onrender.com", "/api/auth/login", NONE],
      ["little-town.onrender.com", "/api/auth/logout", CLEARED_NONE],
    ];
    for (const [host, path, expected] of cases) {
      for (const extra of [{}, proxied]) {
        const res = await post(littleTown.url, path, {
          host,
          origin: LITTLE_TOWN_FRONTEND,
          ...extra,
        });
        expect(res.headers.get("set-cookie")).toBe(expected);
      }
    }
  });
});

describe("cross-site writes stay rejected for both tenants", () => {
  const evil = "https://evil.example";

  test("an off-allowlist Origin is refused before any route runs", async () => {
    apiOnlyEnv();
    const cookie = { cookie: "authToken=test-token" };
    for (const [tenant, extra] of [
      [diamondDogs, proxied],
      [littleTown, {}],
    ] as const) {
      const before = tenant.writes.length;
      const res = await post(tenant.url, "/api/admin/bingo", {
        host: RENDER_HOST,
        origin: evil,
        ...cookie,
        ...extra,
      });
      expect(res.status).toBeGreaterThanOrEqual(400);
      expect(tenant.writes.length).toBe(before);
    }
  });

  test("the allowed Origin with a session cookie still writes", async () => {
    apiOnlyEnv();
    const res = await post(diamondDogs.url, "/api/admin/bingo", {
      host: RENDER_HOST,
      origin: PAGES_ORIGIN,
      cookie: "authToken=test-token",
      ...proxied,
    });
    expect(res.status).toBe(201);
    const lt = await post(littleTown.url, "/api/admin/bingo", {
      host: "api.littletown.gay",
      origin: LITTLE_TOWN_FRONTEND,
      cookie: "authToken=test-token",
    });
    expect(lt.status).toBe(201);
  });

  test("a write without a cookie is still unauthorized", async () => {
    apiOnlyEnv();
    const res = await post(diamondDogs.url, "/api/admin/bingo", {
      host: RENDER_HOST,
      origin: PAGES_ORIGIN,
      ...proxied,
    });
    expect(res.status).toBe(401);
  });
});
