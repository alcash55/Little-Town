/**
 * The recovery relay is a Cloudflare Worker that turns the backend's
 * password-reset request into one Resend email. A reset link is a password in
 * disguise, so these tests pin who may send one, where it may point, and that
 * nothing sensitive reaches a log or a response.
 */
import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { readFileSync } from "node:fs";
import relay, { type RelayEnv } from "../../../deploy/recovery-relay/worker.js";

const SECRET = "relay-test-".padEnd(40, "x");
const API_KEY = "provider-test-key";
const TO = "member@example.test";
const TOKEN = "ab".repeat(32);
const LINK = `https://littletown.gay/recover#token=${TOKEN}`;
const env: RelayEnv = {
  CLAN_NAME: "Little Town",
  SENDER_ADDRESS: "no-reply@littletown.gay",
  FRONTEND_HOST: "littletown.gay",
  RECOVERY_DELIVERY_SECRET: SECRET,
  RESEND_API_KEY: API_KEY,
};
const message = { to: TO, url: LINK, expiresInMinutes: 60 };

let sent: { url: string; init: RequestInit }[] = [];
let reply: () => Response | Promise<Response>;
let logs: unknown[][] = [];
const spies: { mockRestore(): void }[] = [];

beforeEach(() => {
  sent = [];
  logs = [];
  reply = () => Response.json({ id: "email-1" });
  const stub = async (url: string, init: RequestInit) => {
    sent.push({ url, init });
    return reply();
  };
  // The Worker only ever calls fetch(url, init), not Bun's preconnect helper.
  spies.push(
    spyOn(globalThis, "fetch").mockImplementation(stub as unknown as typeof fetch)
  );
  for (const level of ["log", "info", "warn", "error"] as const)
    spies.push(
      spyOn(console, level).mockImplementation((...args: unknown[]) => {
        logs.push(args);
      })
    );
});
afterEach(() => {
  for (const spy of spies.splice(0)) spy.mockRestore();
});

type Call = {
  body?: unknown;
  secret?: string | null;
  method?: string;
  path?: string;
  type?: string;
  env?: Partial<RelayEnv>;
};
function call({
  body = message,
  secret = `Bearer ${SECRET}`,
  method = "POST",
  path = "/",
  type = "application/json",
  env: overrides = {},
}: Call = {}) {
  const headers = new Headers({ "Content-Type": type });
  if (secret !== null) headers.set("Authorization", secret);
  return relay.fetch(
    new Request(`https://relay.example.test${path}`, {
      method,
      headers,
      body:
        method === "GET"
          ? undefined
          : typeof body === "string"
            ? body
            : JSON.stringify(body),
    }),
    { ...env, ...overrides }
  );
}
const sentBody = () => JSON.parse(String(sent[0].init.body));

describe("recovery relay", () => {
  test("sends one readable email through Resend and answers 202", async () => {
    const response = await call();
    expect(response.status).toBe(202);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe("https://api.resend.com/emails");
    expect(sent[0].init.method).toBe("POST");
    // A redirect would hand the API key and the link to another host.
    expect(sent[0].init.redirect).toBe("manual");
    expect(sent[0].init.signal).toBeInstanceOf(AbortSignal);
    const headers = new Headers(sent[0].init.headers);
    expect(headers.get("authorization")).toBe(`Bearer ${API_KEY}`);
    // Resend answers 403 to requests with no User-Agent.
    expect(headers.get("user-agent")).toBeTruthy();

    const body = sentBody();
    expect(body.from).toBe("Little Town <no-reply@littletown.gay>");
    expect(body.to).toEqual([TO]);
    expect(body.subject).toBe("Reset your Little Town password");
    expect(body.text).toContain(LINK);
    expect(body.text).toContain("expires in 1 hour");
    expect(body.html).toContain(`href="${LINK}"`);
    expect(body.html).toContain("expires in 1 hour");
  });

  test("clan name, sender and host come from config", async () => {
    const url = `https://dogs.example.test/recover#token=${TOKEN}`;
    const dogs = {
      CLAN_NAME: "Dogs & Co",
      SENDER_ADDRESS: "no-reply@mail.example.test",
      FRONTEND_HOST: "dogs.example.test",
    };
    expect((await call({ body: { ...message, url }, env: dogs })).status).toBe(202);
    expect(sentBody().from).toBe("Dogs & Co <no-reply@mail.example.test>");
    expect(sentBody().subject).toBe("Reset your Dogs & Co password");
    expect(sentBody().html).toContain("Dogs &amp; Co");
    // One clan's Worker must refuse the other clan's links.
    expect((await call({ env: dogs })).status).toBe(422);
    expect(sent).toHaveLength(1);
  });

  test("the same message keeps its idempotency key and a new link gets a new one", async () => {
    await call();
    await call();
    await call({
      body: { ...message, url: LINK.replace(TOKEN, "cd".repeat(32)) },
    });
    const keys = sent.map(({ init }) =>
      new Headers(init.headers).get("idempotency-key")
    );
    expect(keys[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });

  test.each([
    ["missing", null],
    ["wrong, same length", `Bearer ${"y".repeat(SECRET.length)}`],
    ["shorter", "Bearer x"],
    ["prefix of the real one", `Bearer ${SECRET.slice(0, -1)}`],
    ["not a bearer token", SECRET],
    ["empty bearer", "Bearer "],
  ])("refuses a secret that is %s", async (_name, secret) => {
    // The bad body shows the secret is checked before anything is parsed.
    const response = await call({ secret, body: "not json" });
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe("Bearer");
    expect(sent).toHaveLength(0);
  });

  test.each([
    ["http", LINK.replace("https:", "http:")],
    ["another host", LINK.replace("littletown.gay", "evil.example")],
    ["a subdomain", LINK.replace("littletown.gay", "x.littletown.gay")],
    ["a lookalike suffix", LINK.replace("littletown.gay", "littletown.gay.evil.example")],
    ["another port", LINK.replace("littletown.gay", "littletown.gay:8443")],
    ["a username that looks like the host", LINK.replace("littletown.gay", "littletown.gay@evil.example")],
    ["credentials", LINK.replace("littletown.gay", "a:b@littletown.gay")],
    ["another path", LINK.replace("/recover", "/logout")],
    ["a query string", LINK.replace("/recover", "/recover?next=evil")],
    ["no token", "https://littletown.gay/recover"],
    ["markup in the token", `https://littletown.gay/recover#token="><img src=x>`],
    ["javascript", "javascript:alert(1)"],
    ["relative", "/recover#token=x"],
    ["not a string", 5],
  ])("refuses a link with %s", async (_name, url) => {
    expect((await call({ body: { ...message, url } })).status).toBe(422);
    expect(sent).toHaveLength(0);
  });

  test.each([
    ["several recipients", { to: [TO, "other@example.test"] }],
    ["a comma-separated list", { to: `${TO},other@example.test` }],
    ["a display name", { to: `Member <${TO}>` }],
    ["a header break", { to: `${TO}\r\nBcc: other@example.test` }],
    ["no address", { to: undefined }],
    ["an overlong address", { to: `${"a".repeat(250)}@example.test` }],
    ["no expiry", { expiresInMinutes: undefined }],
    ["a zero expiry", { expiresInMinutes: 0 }],
    ["a fractional expiry", { expiresInMinutes: 1.5 }],
    ["a text expiry", { expiresInMinutes: "60" }],
  ])("refuses %s", async (_name, change) => {
    expect((await call({ body: { ...message, ...change } })).status).toBe(422);
    expect(sent).toHaveLength(0);
  });

  test("separates malformed requests from invalid messages", async () => {
    expect((await call({ body: "{" })).status).toBe(400);
    expect((await call({ body: "null" })).status).toBe(422);
    expect((await call({ body: "[]" })).status).toBe(422);
    expect((await call({ type: "text/plain" })).status).toBe(415);
    expect((await call({ body: "x".repeat(5000) })).status).toBe(413);
    expect((await call({ path: "/other" })).status).toBe(404);
    const get = await call({ method: "GET" });
    expect(get.status).toBe(405);
    expect(get.headers.get("allow")).toBe("POST");
    expect(sent).toHaveLength(0);
  });

  test("uses the stated expiry", async () => {
    await call({ body: { ...message, expiresInMinutes: 30 } });
    expect(sentBody().text).toContain("expires in 30 minutes");
  });

  test.each([
    ["CLAN_NAME", ""],
    ["CLAN_NAME", "Town <x@evil.example>"],
    ["SENDER_ADDRESS", ""],
    ["SENDER_ADDRESS", "not an address"],
    ["FRONTEND_HOST", ""],
    ["FRONTEND_HOST", "https://littletown.gay"],
    ["RECOVERY_DELIVERY_SECRET", undefined],
    ["RECOVERY_DELIVERY_SECRET", "short"],
    ["RESEND_API_KEY", undefined],
  ])("sends nothing while %s is %p", async (name, value) => {
    const secret = `Bearer ${name === "RECOVERY_DELIVERY_SECRET" ? value : SECRET}`;
    const response = await call({ secret, env: { [name]: value } });
    expect(response.status).toBe(500);
    expect(sent).toHaveLength(0);
    expect(JSON.stringify(logs)).toContain("not_configured");
  });

  test.each([
    [400, 502],
    [401, 502],
    [403, 502],
    [302, 502],
    [409, 503],
    [422, 502],
    [429, 503],
    [500, 503],
    [503, 503],
  ])("reports Resend status %p as %p, never as success", async (status, expected) => {
    reply = () =>
      Response.json({ name: "validation_error", message: TO }, { status });
    expect((await call()).status).toBe(expected);
    expect(sent).toHaveLength(1);
  });

  test("passes on how long Resend asks callers to wait", async () => {
    reply = () =>
      Response.json(
        { name: "rate_limit_exceeded" },
        { status: 429, headers: { "Retry-After": "7" } }
      );
    expect((await call()).headers.get("retry-after")).toBe("7");
  });

  test("a timeout is 504 and a lost connection is 502", async () => {
    reply = () => {
      throw new DOMException("timed out", "TimeoutError");
    };
    expect((await call()).status).toBe(504);
    reply = () => {
      throw new TypeError(`could not send ${LINK}`);
    };
    expect((await call()).status).toBe(502);
  });

  test("logs and responses never hold the link, address or a secret", async () => {
    const text: string[] = [];
    const leak = `${TO} ${LINK} ${SECRET} ${API_KEY}`;
    const run = async (options?: Call) => {
      const response = await call(options);
      text.push(await response.text(), JSON.stringify([...response.headers]));
    };
    await run();
    await run({ secret: "Bearer wrong" });
    await run({ body: { ...message, url: `${LINK}x` } });
    await run({ body: leak });
    await run({ env: { SENDER_ADDRESS: "" } });
    reply = () => Response.json({ name: leak, message: leak }, { status: 403 });
    await run();
    reply = () => new Response(leak, { status: 500 });
    await run();
    reply = () => {
      throw new Error(leak);
    };
    await run();
    expect(logs.length).toBeGreaterThan(0);
    const output = text.join() + logs.flat().map((x) => Bun.inspect(x)).join();
    for (const value of [TO, TOKEN, SECRET, API_KEY])
      expect(output).not.toContain(value);
  });

  test("a known Resend error name is logged so a full quota can be told from a bad key", async () => {
    reply = () => Response.json({ name: "daily_quota_exceeded" }, { status: 429 });
    await call();
    expect(JSON.stringify(logs)).toContain("daily_quota_exceeded");
  });

  test("Cloudflare is told not to log requests, and each clan has its own Worker", () => {
    const config = Bun.JSONC.parse(
      readFileSync(
        new URL("../../../deploy/recovery-relay/wrangler.jsonc", import.meta.url),
        "utf8"
      )
    ) as {
      observability: { logs: { invocation_logs: boolean } };
      env: Record<string, { vars: Record<string, string> }>;
    };
    expect(config.observability.logs.invocation_logs).toBe(false);
    expect(config.env["little-town"].vars.FRONTEND_HOST).toBe("littletown.gay");
    expect(config.env["diamond-dogs"].vars.CLAN_NAME).toBe("The Diamond Dogs");
    for (const clan of Object.values(config.env)) {
      expect(clan.vars).not.toHaveProperty("RECOVERY_DELIVERY_SECRET");
      expect(clan.vars).not.toHaveProperty("RESEND_API_KEY");
    }
  });
});
