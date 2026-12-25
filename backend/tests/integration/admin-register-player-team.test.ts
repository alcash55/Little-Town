/**
 * POST /bingo/players must hold a team id to the same rule as the team
 * patch: a UUID that belongs to the active bingo. The hiscore lookup is
 * mocked, so no real network call happens.
 */
process.env.JWT_SECRET = "admin-register-player-team-secret-do-not-use-elsewhere";

import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test";
import express from "express";
import type http from "node:http";

import { getBingoPlayer } from "../../src/db/players.js";
import {
  deleteTestBingo,
  deleteTestUser,
  getLocalStackConfig,
  insertTestBingo,
  insertTestTeam,
  insertTestUser,
  jsonRequest,
  signTestToken,
  startTestServer,
  uniqueSuffix,
  type BingoRow,
  type BingoTeamRow,
  type TestUser,
} from "./helpers.js";

mock.module("../../src/services/hiscores.js", () => ({
  hiscores: mock(async () => null),
}));

const { errorHandler } = await import("../../src/middleware/errorHandler.js");
const { default: adminRoutes } = await import("../../src/routes/admin.js");

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[admin-register-player-team.test.ts] skipping: ${stack.reason}`);
}

const createdBingoIds: string[] = [];
let admin: TestUser;
let token: string;
let server: http.Server;
let port: number;
let bingo: BingoRow;
let team: BingoTeamRow;
let otherTeam: BingoTeamRow;
let suffix: string;

beforeAll(async () => {
  if (!stack.reachable) return;
  const app = express();
  app.use(express.json());
  app.use("/api/admin", adminRoutes);
  app.use(errorHandler);
  ({ server, port } = await startTestServer(app));

  admin = await insertTestUser("admin", "RegTeam");
  token = signTestToken(admin);

  suffix = uniqueSuffix();
  // getActiveBingo() resolves to the newest draft/active bingo, so the other
  // bingo is created first.
  const otherBingo = await insertTestBingo(`RegTeam other ${suffix}`);
  createdBingoIds.push(otherBingo.id);
  otherTeam = await insertTestTeam(otherBingo.id, "Other team");

  bingo = await insertTestBingo(`RegTeam main ${suffix}`);
  createdBingoIds.push(bingo.id);
  team = await insertTestTeam(bingo.id, "Main team");
});

afterAll(async () => {
  server?.close();
  if (!stack.reachable) return;
  await Promise.all(
    createdBingoIds.map((id) => deleteTestBingo(id).catch(() => undefined))
  );
  if (admin) await deleteTestUser(admin.id);
});

function register(body: unknown) {
  return jsonRequest(port, "POST", "/api/admin/bingo/players", { token, body });
}

describe.skipIf(!stack.reachable)("POST /bingo/players teamId", () => {
  test("rejects a team from another bingo and registers nobody", async () => {
    const rsn = `Far${suffix}`.slice(0, 12);
    const res = await register({ rsn, teamId: otherTeam.id });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("teamId must be a team in this bingo");
    expect(await getBingoPlayer(bingo.id, rsn)).toBeNull();
  });

  test("rejects a teamId that is not a UUID and registers nobody", async () => {
    const rsn = `Bad${suffix}`.slice(0, 12);
    const res = await register({ rsn, teamId: "not-a-uuid" });
    expect(res.status).toBe(400);
    expect(await getBingoPlayer(bingo.id, rsn)).toBeNull();
  });

  test("registers with a team of this bingo", async () => {
    const rsn = `Own${suffix}`.slice(0, 12);
    const res = await register({ rsn, teamId: team.id });
    expect(res.status).toBe(201);
    expect((await getBingoPlayer(bingo.id, rsn))?.team_id).toBe(team.id);
  });

  test("registers with no team when teamId is omitted", async () => {
    const rsn = `None${suffix}`.slice(0, 12);
    const res = await register({ rsn });
    expect(res.status).toBe(201);
    expect((await getBingoPlayer(bingo.id, rsn))?.team_id).toBeNull();
  });
});
