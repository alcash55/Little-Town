import { afterAll, beforeAll, expect, spyOn, test } from "bun:test";
import express from "express";
import type http from "node:http";
import relay, {
  type RelayEnv,
} from "../../../deploy/recovery-relay/worker.js";
import { getDb } from "../../src/db/client.js";
import { loginUser } from "../../src/db/users.js";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import { createRecoveryRoutes } from "../../src/routes/accountRecovery.js";
import { digest } from "../../src/services/accountRecovery.js";
import {
  deleteTestUser,
  getLocalStackConfig,
  insertTestUser,
  jsonRequest,
  startTestServer,
  uniqueSuffix,
  type TestUser,
} from "./helpers.js";

// Local backend and database -> the relay over HTTP -> a stand-in for Resend.
// Only the two public addresses are swapped for local ones. Nothing is emailed.
const RELAY_URL = "https://relay.example.test/";
const RESEND_URL = "https://api.resend.com/emails";
const SECRET = "relay-test-".padEnd(40, "x");
const API_KEY = "re_local_placeholder";
const relayEnv: RelayEnv = {
  CLAN_NAME: "Little Town",
  SENDER_ADDRESS: "no-reply@clan.example.test",
  FRONTEND_HOST: "clan.example.test",
  RECOVERY_DELIVERY_SECRET: SECRET,
  RESEND_API_KEY: API_KEY,
};
const settings = {
  FRONTEND_URL: "https://clan.example.test",
  RECOVERY_DELIVERY_URL: RELAY_URL,
  RECOVERY_DELIVERY_SECRET: SECRET,
};

type Email = { from: string; to: string[]; subject: string; text: string };
const emails: Email[] = [];
const relayStatuses: number[] = [];
let resendStatus = 200;

const stack = await getLocalStackConfig();
const realFetch = globalThis.fetch;
const savedEnv = Object.fromEntries(
  Object.keys(settings).map((key) => [key, process.env[key]])
);
let resendServer: ReturnType<typeof Bun.serve>;
let relayServer: ReturnType<typeof Bun.serve>;
let backend: http.Server;
let port: number;
let account: TestUser;
let email: string;

const post = (path: string, body: object) =>
  jsonRequest(port, "POST", `/api/auth/recovery/${path}`, { body });

/** The reset email goes out after the 202, so wait for the relay's answer. */
async function requestReset(): Promise<number> {
  const answered = relayStatuses.length;
  expect((await post("request", { email })).status).toBe(202);
  const deadline = Date.now() + 5_000;
  while (relayStatuses.length === answered) {
    if (Date.now() > deadline)
      throw new Error("The backend did not call the relay within 5 seconds");
    await Bun.sleep(10);
  }
  return relayStatuses.at(-1)!;
}

beforeAll(async () => {
  if (!stack.reachable)
    throw new Error("Recovery relay test requires real local Supabase");
  Object.assign(process.env, settings);
  resendServer = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(request) {
      if (
        request.headers.get("authorization") !== `Bearer ${API_KEY}` ||
        !request.headers.get("user-agent")
      )
        return Response.json({ name: "invalid_api_key" }, { status: 403 });
      if (resendStatus !== 200)
        return Response.json(
          { name: "internal_server_error", message: `Failed for ${email}` },
          { status: resendStatus }
        );
      emails.push((await request.json()) as Email);
      return Response.json({ id: "local" });
    },
  });
  relayServer = Bun.serve({
    port: 0,
    hostname: "127.0.0.1",
    async fetch(request) {
      const response = await relay.fetch(request, relayEnv);
      relayStatuses.push(response.status);
      return response;
    },
  });
  const local: Record<string, string> = {
    [RELAY_URL]: `http://127.0.0.1:${relayServer.port}/`,
    [RESEND_URL]: `http://127.0.0.1:${resendServer.port}/`,
  };
  globalThis.fetch = Object.assign(
    (input: Parameters<typeof fetch>[0], init?: RequestInit) =>
      realFetch(typeof input === "string" ? (local[input] ?? input) : input, init),
    { preconnect: realFetch.preconnect }
  );

  account = await insertTestUser("user", "RelayRecovery");
  email = `${account.username}@example.test`.toLowerCase();
  const { error } = await getDb()
    .from("users")
    .update({ email })
    .eq("id", account.id);
  if (error) throw error;
  const app = express();
  app.use(express.json());
  app.use("/api/auth/recovery", createRecoveryRoutes());
  app.use(errorHandler);
  ({ server: backend, port } = await startTestServer(app));
});

afterAll(async () => {
  globalThis.fetch = realFetch;
  for (const [key, value] of Object.entries(savedEnv)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  backend?.close();
  relayServer?.stop(true);
  resendServer?.stop(true);
  if (account) await deleteTestUser(account.id);
  if (email)
    await getDb().from("recovery_limits").delete().eq("key_hash", digest(email));
});

test("a failed send leaks nothing, and asking again delivers a link that works", async () => {
  const logged: unknown[][] = [];
  const spies = (["warn", "error", "log", "info"] as const).map((level) =>
    spyOn(console, level).mockImplementation((...args) => {
      logged.push(args);
    })
  );
  try {
    resendStatus = 500;
    expect(await requestReset()).toBe(503);
    expect(emails).toHaveLength(0);

    resendStatus = 200;
    expect(await requestReset()).toBe(202);
    // The backend reports the first failure after the relay has answered.
    await Bun.sleep(50);
  } finally {
    for (const spy of spies) spy.mockRestore();
  }

  expect(emails).toHaveLength(1);
  const [message] = emails;
  expect(message.to).toEqual([email]);
  expect(message.from).toBe("Little Town <no-reply@clan.example.test>");
  expect(message.subject).toBe("Reset your Little Town password");
  const token = message.text.match(
    /^https:\/\/clan\.example\.test\/recover#token=([a-f0-9]{64})$/m
  )?.[1];
  if (!token) throw new Error(`No reset link in the email: ${message.text}`);

  const output = JSON.stringify(logged);
  expect(output).toContain("resend_refused");
  expect(output).toContain("request_failed");
  for (const secret of [email, token, SECRET, API_KEY, "#token="])
    expect(output).not.toContain(secret);

  const password = `relay test ${uniqueSuffix()}`;
  expect((await post("consume", { token, password })).status).toBe(200);
  expect((await loginUser(account.username, password))?.id).toBe(account.id);
  expect((await post("consume", { token, password })).status).not.toBe(200);
});
