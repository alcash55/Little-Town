/**
 * Roster writes (team move, draft, captain) must only accept a team that is
 * a real UUID and belongs to the bingo being edited. The database has no
 * composite constraint tying bingo_players.team_id to the same bingo, so a
 * team id from another bingo used to be stored as-is.
 *
 * Real Express app + real admin.ts router against the local stack.
 */
process.env.JWT_SECRET = "roster-team-ownership-test-secret-do-not-use-elsewhere";

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import express from "express";
import type http from "node:http";

import { errorHandler } from "../../src/middleware/errorHandler.js";
import adminRoutes from "../../src/routes/admin.js";
import { getBingoPlayer, registerBingoPlayer } from "../../src/db/players.js";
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

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[roster-team-ownership.test.ts] skipping: ${stack.reason}`);
}

const createdBingoIds: string[] = [];
let admin: TestUser;
let token: string;
let server: http.Server;
let port: number;

// getActiveBingo() resolves to the newest draft/active bingo, so the "other"
// bingo is created first and the bingo under test second.
let otherBingo: BingoRow;
let bingo: BingoRow;
let team: BingoTeamRow;
let otherTeam: BingoTeamRow;
let rsn: string;

async function teamIdOf(playerRsn: string): Promise<string | null> {
  const player = await getBingoPlayer(bingo.id, playerRsn);
  return player?.team_id ?? null;
}

beforeAll(async () => {
  if (!stack.reachable) return;
  const app = express();
  app.use(express.json());
  app.use("/api/admin", adminRoutes);
  app.use(errorHandler);
  ({ server, port } = await startTestServer(app));

  admin = await insertTestUser("admin", "RosterOwn");
  token = signTestToken(admin);

  const suffix = uniqueSuffix();
  otherBingo = await insertTestBingo(`RosterOwn other ${suffix}`);
  createdBingoIds.push(otherBingo.id);
  otherTeam = await insertTestTeam(otherBingo.id, "Other team");

  bingo = await insertTestBingo(`RosterOwn main ${suffix}`);
  createdBingoIds.push(bingo.id);
  team = await insertTestTeam(bingo.id, "Main team");

  rsn = `Own${suffix}`.slice(0, 12);
  await registerBingoPlayer(bingo.id, rsn);
});

afterAll(async () => {
  server?.close();
  if (!stack.reachable) return;
  await Promise.all(
    createdBingoIds.map((id) => deleteTestBingo(id).catch(() => undefined))
  );
  if (admin) await deleteTestUser(admin.id);
});

function patch(path: string, body: unknown) {
  return jsonRequest(port, "PATCH", `/api/admin${path}`, { token, body });
}

describe.skipIf(!stack.reachable)("PATCH /bingo/players/:rsn/team", () => {
  test("rejects a team from another bingo and leaves the player unchanged", async () => {
    const res = await patch(`/bingo/players/${rsn}/team`, {
      teamId: otherTeam.id,
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await teamIdOf(rsn)).toBeNull();
  });

  test("rejects a teamId that is not a UUID", async () => {
    const res = await patch(`/bingo/players/${rsn}/team`, {
      teamId: "not-a-uuid",
    });
    expect(res.status).toBe(400);
    expect(await teamIdOf(rsn)).toBeNull();
  });

  test("assigns a team of this bingo, then unassigns with null", async () => {
    const assigned = await patch(`/bingo/players/${rsn}/team`, {
      teamId: team.id,
    });
    expect(assigned.status).toBe(200);
    expect(await teamIdOf(rsn)).toBe(team.id);

    const cleared = await patch(`/bingo/players/${rsn}/team`, {
      teamId: null,
    });
    expect(cleared.status).toBe(200);
    expect(await teamIdOf(rsn)).toBeNull();
  });
});

describe.skipIf(!stack.reachable)("POST /bingo/draft", () => {
  test("rejects the whole draft when any assignment names a foreign team", async () => {
    const res = await jsonRequest(port, "POST", "/api/admin/bingo/draft", {
      token,
      body: [
        { rsn, teamId: team.id },
        { rsn: `${rsn}x`, teamId: otherTeam.id },
      ],
    });
    expect(res.status).toBe(400);
    expect(await teamIdOf(rsn)).toBeNull();
  });

  test("rejects a teamId that is not a UUID", async () => {
    const res = await jsonRequest(port, "POST", "/api/admin/bingo/draft", {
      token,
      body: [{ rsn, teamId: "nope" }],
    });
    expect(res.status).toBe(400);
  });

  test("applies a valid draft", async () => {
    const res = await jsonRequest(port, "POST", "/api/admin/bingo/draft", {
      token,
      body: [{ rsn, teamId: team.id }],
    });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ succeeded: 1, failed: [] });
    expect(await teamIdOf(rsn)).toBe(team.id);
  });
});

describe.skipIf(!stack.reachable)("DELETE /bingo/draft", () => {
  test("resets teams instead of matching DELETE /bingo/:bingoId", async () => {
    await patch(`/bingo/players/${rsn}/team`, { teamId: team.id });
    const res = await jsonRequest(port, "DELETE", "/api/admin/bingo/draft", {
      token,
    });
    expect(res.status).toBe(200);
    expect(await teamIdOf(rsn)).toBeNull();
  });
});

describe.skipIf(!stack.reachable)("PATCH /bingo/players/:rsn/captain", () => {
  test("still rejects a team from another bingo (set_team_captain RPC check)", async () => {
    const res = await patch(`/bingo/players/${rsn}/captain`, {
      captainTeamId: otherTeam.id,
    });
    expect(res.status).toBe(404);
  });

  test("rejects a captainTeamId that is not a UUID with 400", async () => {
    const res = await patch(`/bingo/players/${rsn}/captain`, {
      captainTeamId: "garbage",
    });
    expect(res.status).toBe(400);
  });

  test("sets and clears a captain on a team of this bingo", async () => {
    const set = await patch(`/bingo/players/${rsn}/captain`, {
      captainTeamId: team.id,
    });
    expect(set.status).toBe(200);
    expect(set.body.data.captain_team_id).toBe(team.id);

    const cleared = await patch(`/bingo/players/${rsn}/captain`, {
      captainTeamId: null,
    });
    expect(cleared.status).toBe(200);
    expect(cleared.body.data.captain_team_id).toBeNull();
  });
});
