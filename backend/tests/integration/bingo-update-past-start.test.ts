/**
 * PUT /api/admin/bingo/:id must not give a draft a start that has passed: the
 * snapshot cron would launch it within minutes, before it is set up.
 */
process.env.JWT_SECRET = "bingo-update-past-start-test-secret";

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import express from "express";
import type http from "node:http";

import { errorHandler } from "../../src/middleware/errorHandler.js";
import adminRoutes from "../../src/routes/admin.js";
import {
  getLocalStackConfig,
  insertTestBingo,
  deleteTestBingo,
  getBingoRow,
  insertTestUser,
  deleteTestUser,
  signTestToken,
  jsonRequest,
  startTestServer,
  uniqueSuffix,
  type TestUser,
} from "./helpers.js";

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[bingo-update-past-start.test.ts] skipping: ${stack.reason}`);
}

const hoursFromNow = (hours: number): string =>
  new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();

const createdBingoIds: string[] = [];
let server: http.Server;
let port: number;
let admin: TestUser;

beforeAll(async () => {
  if (!stack.reachable) return;
  const app = express();
  app.use(express.json());
  app.use("/api/admin", adminRoutes);
  app.use(errorHandler);
  ({ server, port } = await startTestServer(app));
  admin = await insertTestUser("admin", "PastStart");
});

afterAll(async () => {
  server?.close();
  if (!stack.reachable) return;
  await Promise.all(createdBingoIds.map((id) => deleteTestBingo(id)));
  await deleteTestUser(admin.id);
});

async function moveStart(
  bingoStatus: "draft" | "complete",
  startDate: string
): Promise<{ status: number; body: unknown; saved: number; original: number }> {
  const original = hoursFromNow(24);
  const bingo = await insertTestBingo(`test-past-start-${uniqueSuffix()}`, {
    status: bingoStatus,
    start_date: original,
    end_date: hoursFromNow(48),
  });
  createdBingoIds.push(bingo.id);
  const { status, body } = await jsonRequest(
    port,
    "PUT",
    `/api/admin/bingo/${bingo.id}`,
    { token: signTestToken(admin), body: { startDate } }
  );
  const row = await getBingoRow(bingo.id);
  return {
    status,
    body,
    saved: Date.parse(row.start_date!),
    original: Date.parse(original),
  };
}

describe.skipIf(!stack.reachable)("PUT /api/admin/bingo/:id start date", () => {
  test("refuses a past start on a draft and keeps the saved one", async () => {
    const result = await moveStart("draft", hoursFromNow(-1));
    expect(result.status).toBe(400);
    expect(result.body).toEqual({
      success: false,
      error: "startDate is in the past. Check the date and time.",
    });
    expect(result.saved).toBe(result.original);
  });

  test("moves a draft to a later start", async () => {
    const start = hoursFromNow(30);
    const result = await moveStart("draft", start);
    expect(result.status).toBe(200);
    expect(result.saved).toBe(Date.parse(start));
  });

  test("lets a finished bingo keep a past start", async () => {
    const start = hoursFromNow(-72);
    const result = await moveStart("complete", start);
    expect(result.status).toBe(200);
    expect(result.saved).toBe(Date.parse(start));
  });
});
