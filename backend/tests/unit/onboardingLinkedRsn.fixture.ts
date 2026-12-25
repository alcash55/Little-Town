import { afterAll, beforeAll, expect, mock, test } from "bun:test";
import express from "express";
import jwt from "jsonwebtoken";
import type { Server } from "node:http";

process.env.JWT_SECRET = "onboarding-linked-rsn-test-only";
process.env.ALLOW_DEV_AUTH = "false";

// Impersonation only accepts a UUID.
const linkedId = "11111111-1111-4111-8111-111111111111";
const claims: Record<string, string> = { [linkedId]: "Zezima" };
const lookups: string[] = [];

mock.module("../../src/db/client.js", () => ({
  getDb: () => ({
    from: (table: string) => {
      if (table !== "rsn_claims") throw new Error(`Unexpected table: ${table}`);
      let userId = "";
      const query = {
        select: () => query,
        eq: (column: string, value: string) => {
          expect(column).toBe("user_id");
          userId = value;
          lookups.push(value);
          return query;
        },
        maybeSingle: async () =>
          userId === "broken"
            ? { data: null, error: { message: "connection refused" } }
            : { data: claims[userId] ? { user_id: userId, rsn: claims[userId] } : null, error: null },
      };
      return query;
    },
  }),
}));
mock.module("../../src/db/users.js", () => ({
  findUserById: async (id: string) => ({
    id,
    username: id,
    role: id === "admin" ? "admin" : "user",
    createdAt: "2026-01-01",
    updatedAt: "2026-01-01",
  }),
}));

const { default: routes } = await import("../../src/routes/onboarding.js");
const { errorHandler } = await import("../../src/middleware/errorHandler.js");

let server: Server;
let url: string;
beforeAll(async () => {
  const app = express();
  app.use("/api/onboarding", routes);
  app.use(errorHandler);
  server = app.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => server.once("listening", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected TCP listener");
  url = `http://127.0.0.1:${address.port}/api/onboarding/rsn`;
});
afterAll(() => server.close());

function request(userId?: string, impersonateId?: string) {
  const headers: Record<string, string> = {};
  if (userId) headers.cookie = `authToken=${jwt.sign({ id: userId }, process.env.JWT_SECRET!)}`;
  if (impersonateId) headers["X-Impersonate-User-Id"] = impersonateId;
  return fetch(url, { headers });
}

test("returns the RSN the caller has linked", async () => {
  const response = await request(linkedId);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ success: true, data: { rsn: "Zezima" } });
});

test("returns null when nothing is linked", async () => {
  const response = await request("unlinked");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ success: true, data: { rsn: null } });
});

test("reads the viewed account while an admin is impersonating", async () => {
  const response = await request("admin", linkedId);
  expect(await response.json()).toEqual({ success: true, data: { rsn: "Zezima" } });
  expect(lookups.at(-1)).toBe(linkedId);
});

test("a failed lookup is an error, never 'not linked'", async () => {
  expect((await request("broken")).status).toBe(500);
});

test("requires a session", async () => {
  expect((await request()).status).toBe(401);
});
