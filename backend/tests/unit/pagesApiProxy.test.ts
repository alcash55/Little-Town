/**
 * The Diamond Dogs frontend is static files on Cloudflare Pages so a sleeping
 * Render instance cannot delay the page. A Pages Function forwards /api/* to
 * Render, which keeps the browser on one origin and the session cookie
 * first-party. These tests pin what that forwarding may and may not do.
 */
import { describe, expect, test } from "bun:test";
import {
  proxyToApi,
  type ProxyEnv,
} from "../../../deploy/diamond-dogs/pages/apiProxy.js";

const SECRET = "s".repeat(32);
const env: ProxyEnv = {
  API_ORIGIN: "https://diamond-dogs-bingo.onrender.com",
  PROXY_SHARED_SECRET: SECRET,
};

/** Captures the request the proxy sends upstream and returns a canned reply. */
function capture(reply: () => Response = () => Response.json({ ok: true })) {
  const seen: { request?: Request } = {};
  const fetcher = async (request: Request) => {
    seen.request = request;
    return reply();
  };
  return { seen, fetcher };
}

function incoming(path: string, init: RequestInit = {}): Request {
  return new Request(`https://dd.pages.dev${path}`, init);
}

describe("proxyToApi", () => {
  test("keeps method, path and query, and targets the API origin", async () => {
    const { seen, fetcher } = capture();
    await proxyToApi(incoming("/api/bingo/board?team=3"), env, fetcher);
    expect(seen.request?.url).toBe(
      "https://diamond-dogs-bingo.onrender.com/api/bingo/board?team=3"
    );
    expect(seen.request?.method).toBe("GET");
  });

  test("forwards a JSON body and the cookie the browser sent", async () => {
    const { seen, fetcher } = capture();
    await proxyToApi(
      incoming("/api/auth/login", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: "authToken=abc",
          origin: "https://dd.pages.dev",
        },
        body: JSON.stringify({ username: "a", password: "b" }),
      }),
      env,
      fetcher
    );
    expect(seen.request?.method).toBe("POST");
    expect(await seen.request?.json()).toEqual({
      username: "a",
      password: "b",
    });
    expect(seen.request?.headers.get("cookie")).toBe("authToken=abc");
    // The API allows its own FRONTEND_URL origin, which is this Pages origin.
    expect(seen.request?.headers.get("origin")).toBe("https://dd.pages.dev");
  });

  test("hands the API the visitor address under the shared secret", async () => {
    const { seen, fetcher } = capture();
    await proxyToApi(
      incoming("/api/auth/login", {
        headers: { "cf-connecting-ip": "203.0.113.7" },
      }),
      env,
      fetcher
    );
    expect(seen.request?.headers.get("x-proxy-secret")).toBe(SECRET);
    expect(seen.request?.headers.get("x-proxy-client-ip")).toBe("203.0.113.7");
  });

  test("a visitor cannot supply their own proxy headers", async () => {
    const { seen, fetcher } = capture();
    await proxyToApi(
      incoming("/api/auth/login", {
        headers: {
          "x-proxy-secret": "guess",
          "x-proxy-client-ip": "1.2.3.4",
          "x-forwarded-for": "5.6.7.8",
          "cf-connecting-ip": "203.0.113.7",
        },
      }),
      env,
      fetcher
    );
    expect(seen.request?.headers.get("x-proxy-secret")).toBe(SECRET);
    expect(seen.request?.headers.get("x-proxy-client-ip")).toBe("203.0.113.7");
    expect(seen.request?.headers.get("x-forwarded-for")).toBeNull();
  });

  test("without a visitor address the secret is not sent at all", async () => {
    const { seen, fetcher } = capture();
    await proxyToApi(incoming("/api/health"), env, fetcher);
    expect(seen.request?.headers.get("x-proxy-secret")).toBeNull();
    expect(seen.request?.headers.get("x-proxy-client-ip")).toBeNull();
  });

  test("passes every Set-Cookie through so login keeps working", async () => {
    const reply = () => {
      const headers = new Headers({ "content-type": "application/json" });
      headers.append("set-cookie", "authToken=abc; Path=/; HttpOnly; Secure");
      headers.append("set-cookie", "other=1; Path=/");
      return new Response("{}", { status: 200, headers });
    };
    const { fetcher } = capture(reply);
    const res = await proxyToApi(incoming("/api/auth/login"), env, fetcher);
    expect(res.headers.getSetCookie()).toEqual([
      "authToken=abc; Path=/; HttpOnly; Secure",
      "other=1; Path=/",
    ]);
  });

  test("returns upstream redirects to the browser instead of following them", async () => {
    let redirectMode: string | undefined;
    const fetcher = async (request: Request) => {
      redirectMode = request.redirect;
      return new Response(null, {
        status: 302,
        headers: { location: "https://elsewhere.example/" },
      });
    };
    const res = await proxyToApi(incoming("/api/x"), env, fetcher);
    expect(redirectMode).toBe("manual");
    expect(res.status).toBe(302);
  });

  test("upstream failure becomes a 502 in the API's error shape", async () => {
    const res = await proxyToApi(incoming("/api/x"), env, async () => {
      throw new Error("connect timeout");
    });
    expect(res.status).toBe(502);
    expect(await res.json()).toEqual({
      success: false,
      error: "The API is not reachable right now. Try again in a moment.",
    });
  });

  test.each([
    ["missing", undefined],
    ["not https", "http://diamond-dogs-bingo.onrender.com"],
    ["has a path", "https://diamond-dogs-bingo.onrender.com/api"],
    ["not a URL", "diamond-dogs-bingo"],
  ])("API_ORIGIN %s: 500 and no upstream call", async (_label, value) => {
    let called = false;
    const res = await proxyToApi(
      incoming("/api/x"),
      { ...env, API_ORIGIN: value },
      async () => {
        called = true;
        return new Response();
      }
    );
    expect(called).toBe(false);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      success: false,
      error: "The API proxy is not configured.",
    });
  });

  test("paths outside /api are refused, so the proxy is not an open relay", async () => {
    let called = false;
    const res = await proxyToApi(incoming("/admin/secret"), env, async () => {
      called = true;
      return new Response();
    });
    expect(called).toBe(false);
    expect(res.status).toBe(404);
  });
});
