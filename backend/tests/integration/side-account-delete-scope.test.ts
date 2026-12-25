/**
 * DELETE /bingo/players/:rsn/side-accounts/:sideAccountId must only remove a
 * side account that belongs to the player named in the URL. It used to delete
 * by id alone, so the :rsn segment was decoration.
 */
process.env.JWT_SECRET = "side-account-scope-test-secret-do-not-use-elsewhere";

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import express from "express";
import type http from "node:http";

import { errorHandler } from "../../src/middleware/errorHandler.js";
import adminRoutes from "../../src/routes/admin.js";
import {
  addSideAccount,
  getSideAccounts,
  registerBingoPlayer,
} from "../../src/db/players.js";
import {
  deleteTestBingo,
  deleteTestUser,
  getLocalStackConfig,
  insertTestBingo,
  insertTestUser,
  jsonRequest,
  signTestToken,
  startTestServer,
  uniqueSuffix,
  type BingoRow,
  type TestUser,
} from "./helpers.js";

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[side-account-delete-scope.test.ts] skipping: ${stack.reason}`);
}

let admin: TestUser;
let token: string;
let server: http.Server;
let port: number;
let bingo: BingoRow;
let ownerId: string;
let ownerRsn: string;
let otherRsn: string;

beforeAll(async () => {
  if (!stack.reachable) return;
  const app = express();
  app.use(express.json());
  app.use("/api/admin", adminRoutes);
  app.use(errorHandler);
  ({ server, port } = await startTestServer(app));

  admin = await insertTestUser("admin", "SideScope");
  token = signTestToken(admin);

  bingo = await insertTestBingo(`SideScope ${uniqueSuffix()}`);
  const suffix = uniqueSuffix().replace(/[^a-z0-9]/gi, "").slice(0, 8);
  ownerRsn = `Own${suffix}`;
  otherRsn = `Oth${suffix}`;
  ownerId = (await registerBingoPlayer(bingo.id, ownerRsn)).id;
  await registerBingoPlayer(bingo.id, otherRsn);
});

afterAll(async () => {
  server?.close();
  if (!stack.reachable) return;
  await deleteTestBingo(bingo.id).catch(() => undefined);
  if (admin) await deleteTestUser(admin.id);
});

function del(rsn: string, sideAccountId: string) {
  return jsonRequest(
    port,
    "DELETE",
    `/api/admin/bingo/players/${rsn}/side-accounts/${sideAccountId}`,
    { token }
  );
}

describe.skipIf(!stack.reachable)("DELETE side account scope", () => {
  test("another player's side account is not removed and returns 404", async () => {
    const side = await addSideAccount(ownerId, `Alt${uniqueSuffix()}`.slice(0, 12));

    const res = await del(otherRsn, side.id);

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect((await getSideAccounts(ownerId)).map((s) => s.id)).toContain(side.id);
  });

  test("a malformed id returns 404, not a server error", async () => {
    const res = await del(ownerRsn, "not-a-uuid");
    expect(res.status).toBe(404);
  });

  test("an unknown player returns 404", async () => {
    const side = await addSideAccount(ownerId, `Alt${uniqueSuffix()}`.slice(0, 12));
    const res = await del("NoSuchPlayer", side.id);
    expect(res.status).toBe(404);
    expect((await getSideAccounts(ownerId)).map((s) => s.id)).toContain(side.id);
  });

  test("the owner's own side account is removed", async () => {
    const side = await addSideAccount(ownerId, `Alt${uniqueSuffix()}`.slice(0, 12));

    const res = await del(ownerRsn, side.id);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect((await getSideAccounts(ownerId)).map((s) => s.id)).not.toContain(side.id);
  });
});
