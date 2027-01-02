/**
 * Cross-process coverage for the shared login account budget (#159).
 *
 * loginAccountLimit.test.ts runs both apps inside the test runner's process,
 * so a budget kept in module memory would still look shared there. This file
 * serves the real login route from two separate OS processes
 * (fixtures/loginServerWorker.ts), so the budget can only be shared through
 * the database. It never waits out the real 15 minutes; the expiry path is
 * covered in loginAccountLimit.test.ts.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { getDb } from "../../src/db/client.js";
import { hashPassword } from "../../src/db/users.js";
import { DEFAULT_LOGIN_RATE_LIMIT_MAX } from "../../src/middleware/loginLimiter.js";
import { getLocalStackConfig, jsonRequest } from "./helpers.js";

const stack = await getLocalStackConfig();
// Random per run: the account only exists for this file, and no literal can leak.
const PASSWORD = `pw-${randomUUID()}`;
const WORKER = fileURLToPath(
  new URL("./fixtures/loginServerWorker.ts", import.meta.url),
);
const workers: Bun.Subprocess<"ignore", "pipe", "pipe">[] = [];
const ids: string[] = [];
const usernames: string[] = [];
let ports: number[];
let nextIp = 1;

async function startWorker(): Promise<number> {
  // An explicit env keeps the parent's LOGIN_RATE_LIMIT_MAX_OVERRIDE and any
  // backend/.env credentials out of the child, so it runs the production
  // limit against the same local database as the test.
  const worker = Bun.spawn(["bun", "--no-env-file", WORKER], {
    env: {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      NODE_ENV: "development",
      JWT_SECRET: randomUUID(),
      SUPABASE_URL: stack.url,
      SUPABASE_SERVICE_ROLE_KEY: stack.serviceRoleKey,
    },
    stdout: "pipe",
    stderr: "pipe",
  });
  workers.push(worker);
  const reader = worker.stdout.getReader();
  const { value } = await reader.read();
  reader.releaseLock();
  if (!value) {
    throw new Error(
      `login worker printed no port: ${await new Response(worker.stderr).text()}`,
    );
  }
  return JSON.parse(new TextDecoder().decode(value)).port;
}

// A fresh client IP per call keeps each worker's per-IP limiter out of the way,
// so only the account budget decides the outcome.
function attempt(port: number, username: string, password: string) {
  return jsonRequest(port, "POST", "/api/auth/login", {
    headers: { "X-Forwarded-For": `198.18.0.${nextIp++}` },
    body: { username, password },
  });
}

beforeAll(async () => {
  if (!stack.reachable) return;
  const hash = await hashPassword(PASSWORD);
  for (let i = 0; i < 2; i++) {
    const username = `Proc${randomUUID().replaceAll("-", "").slice(0, 12)}`;
    const { data, error } = await getDb()
      .from("users")
      .insert({ username, password_hash: hash, role: "user" })
      .select("id")
      .single();
    if (error || !data) throw new Error("Cannot seed cross-process account");
    ids.push(data.id);
    usernames.push(username);
  }
  ports = [await startWorker(), await startWorker()];
});
afterAll(async () => {
  workers.forEach((worker) => worker.kill());
  await Promise.all(workers.map((worker) => worker.exited));
  if (ids.length) {
    const { error } = await getDb().from("users").delete().in("id", ids);
    expect(error).toBeNull();
  }
});

describe.skipIf(!stack.reachable)(
  "login account budget across separate backend processes",
  () => {
    test("attempts split between two processes exhaust one budget, and other accounts are unaffected", async () => {
      expect(ports[0]).not.toBe(ports[1]);
      for (let i = 0; i < DEFAULT_LOGIN_RATE_LIMIT_MAX; i++) {
        expect(
          (await attempt(ports[i % 2], usernames[0], "wrong")).status,
        ).toBe(401);
      }
      for (const port of ports) {
        const blocked = await attempt(port, usernames[0], PASSWORD);
        expect(blocked.status).toBe(401);
        expect(blocked.headers["set-cookie"]).toBeUndefined();
      }
      for (const port of ports) {
        const other = await attempt(port, usernames[1], PASSWORD);
        expect(other.status).toBe(200);
        expect(other.body.data.user.id).toBe(ids[1]);
      }
    });
  },
);
