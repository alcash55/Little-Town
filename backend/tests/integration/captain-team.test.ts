/**
 * Scoring reads bingo_players.team_id and the drafter board shows
 * captain_team_id. These tests hold the two together: a captain is always on
 * the team they captain, whichever writer touches the row.
 *
 * Real Express app + real admin.ts router against the local stack.
 */
process.env.JWT_SECRET = "captain-team-test-secret-do-not-use-elsewhere";

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { SQL, type TransactionSQL } from "bun";
import express from "express";
import type http from "node:http";

import { getDb } from "../../src/db/client.js";
import { getBingoPlayer, registerBingoPlayer } from "../../src/db/players.js";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import adminRoutes from "../../src/routes/admin.js";
import {
  deleteTestBingo,
  deleteTestUser,
  getLocalStackConfig,
  insertTestBingo,
  insertTestTeam,
  insertTestUser,
  jsonRequest,
  resolveDbUrl,
  signTestToken,
  startTestServer,
  uniqueSuffix,
  type BingoRow,
  type BingoTeamRow,
  type TestUser,
} from "./helpers.js";

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[captain-team.test.ts] skipping: ${stack.reason}`);
}
const dbUrl = stack.reachable ? await resolveDbUrl() : null;

const createdBingoIds: string[] = [];
let admin: TestUser;
let token: string;
let server: http.Server;
let port: number;

// Each test gets its own bingo. It is the newest, so getActiveBingo() picks it.
let bingo: BingoRow;
let teamA: BingoTeamRow;
let teamB: BingoTeamRow;

beforeAll(async () => {
  if (!stack.reachable) return;
  const app = express();
  app.use(express.json());
  app.use("/api/admin", adminRoutes);
  app.use(errorHandler);
  ({ server, port } = await startTestServer(app));
  admin = await insertTestUser("admin", "CaptainTeam");
  token = signTestToken(admin);
});

beforeEach(async () => {
  if (!stack.reachable) return;
  bingo = await insertTestBingo(`CaptainTeam ${uniqueSuffix()}`);
  createdBingoIds.push(bingo.id);
  teamA = await insertTestTeam(bingo.id, "A");
  teamB = await insertTestTeam(bingo.id, "B");
  await registerBingoPlayer(bingo.id, "xena", teamA.id);
  await registerBingoPlayer(bingo.id, "yuri", teamB.id);
});

afterAll(async () => {
  server?.close();
  if (!stack.reachable) return;
  await Promise.all(
    createdBingoIds.map((id) => deleteTestBingo(id).catch(() => undefined))
  );
  if (admin) await deleteTestUser(admin.id);
});

function api(method: string, path: string, body?: unknown) {
  return jsonRequest(port, method, `/api/admin${path}`, { token, body });
}

function setCaptain(rsn: string, captainTeamId: string | null) {
  return api("PATCH", `/bingo/players/${rsn}/captain`, { captainTeamId });
}

async function teamsOf(rsn: string) {
  const player = await getBingoPlayer(bingo.id, rsn);
  return { team: player?.team_id, captainOf: player?.captain_team_id };
}

describe.skipIf(!stack.reachable)("setting a captain", () => {
  test("puts the player on the team they now captain", async () => {
    const res = await setCaptain("xena", teamB.id);
    expect(res.status).toBe(200);
    expect(res.body.data.team_id).toBe(teamB.id);
    expect(await teamsOf("xena")).toEqual({
      team: teamB.id,
      captainOf: teamB.id,
    });
  });

  test("leaves the replaced captain on the team as a normal player", async () => {
    await setCaptain("yuri", teamB.id);
    await setCaptain("xena", teamB.id);
    expect(await teamsOf("yuri")).toEqual({ team: teamB.id, captainOf: null });
  });

  test("moves a captain who takes over another team", async () => {
    await setCaptain("xena", teamA.id);
    await setCaptain("xena", teamB.id);
    expect(await teamsOf("xena")).toEqual({
      team: teamB.id,
      captainOf: teamB.id,
    });
  });

  test("keeps the player on their team when the captaincy is removed", async () => {
    await setCaptain("xena", teamB.id);
    await setCaptain("xena", null);
    expect(await teamsOf("xena")).toEqual({ team: teamB.id, captainOf: null });
  });
});

describe.skipIf(!stack.reachable)("other writers", () => {
  test("Reset Teams clears everyone except captains", async () => {
    await setCaptain("xena", teamA.id);
    const res = await api("DELETE", "/bingo/draft");
    expect(res.status).toBe(200);
    expect(await teamsOf("xena")).toEqual({
      team: teamA.id,
      captainOf: teamA.id,
    });
    expect(await teamsOf("yuri")).toEqual({ team: null, captainOf: null });
  });

  test("the database refuses a write that splits a captain from their team", async () => {
    await setCaptain("xena", teamA.id);
    const { error } = await getDb()
      .from("bingo_players")
      .update({ team_id: teamB.id })
      .eq("bingo_id", bingo.id)
      .eq("rsn", "xena");
    expect(error?.code).toBe("23514");
    expect((await teamsOf("xena")).team).toBe(teamA.id);
  });

  test("deleting a captain's team leaves them with neither", async () => {
    await setCaptain("xena", teamA.id);
    const { error } = await getDb()
      .from("bingo_teams")
      .delete()
      .eq("id", teamA.id);
    expect(error).toBeNull();
    expect(await teamsOf("xena")).toEqual({ team: null, captainOf: null });
  });
});

describe.skipIf(!stack.reachable)("a write from a stale page", () => {
  test("rejects the whole draft when it moves a captain, and saves nothing", async () => {
    await setCaptain("xena", teamA.id);
    const res = await api("POST", "/bingo/draft", [
      { rsn: "xena", teamId: teamB.id },
      { rsn: "yuri", teamId: teamA.id },
    ]);
    expect(res.status).toBe(409);
    expect(res.body.error).toBe(
      "Nothing was saved because this draft takes a captain off their team: xena. Check the board and submit again."
    );
    expect((await teamsOf("xena")).team).toBe(teamA.id);
    expect((await teamsOf("yuri")).team).toBe(teamB.id);
  });

  test("rejects a draft that leaves a captain in the pool", async () => {
    await setCaptain("xena", teamA.id);
    const res = await api("POST", "/bingo/draft", [
      { rsn: "xena", teamId: null },
    ]);
    expect(res.status).toBe(409);
    expect((await teamsOf("xena")).team).toBe(teamA.id);
  });

  test("matches a captain's name in any letter case, as the database does", async () => {
    await setCaptain("xena", teamA.id);
    const res = await api("POST", "/bingo/draft", [
      { rsn: "XENA", teamId: teamB.id },
    ]);
    expect(res.status).toBe(409);
  });

  test("accepts a draft that keeps the captain on their team", async () => {
    await setCaptain("xena", teamA.id);
    const res = await api("POST", "/bingo/draft", [
      { rsn: "xena", teamId: teamA.id },
      { rsn: "yuri", teamId: teamA.id },
    ]);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ succeeded: 2, failed: [] });
    expect((await teamsOf("yuri")).team).toBe(teamA.id);
  });

  for (const target of ["another team", "no team"]) {
    test(`rejects moving a captain to ${target} on its own`, async () => {
      await setCaptain("xena", teamA.id);
      const res = await api("PATCH", "/bingo/players/xena/team", {
        teamId: target === "no team" ? null : teamB.id,
      });
      expect(res.status).toBe(409);
      expect(res.body.error).toBe(
        '"xena" captains another team. Change their captain setting first.'
      );
      expect((await teamsOf("xena")).team).toBe(teamA.id);
    });
  }
});

const MIGRATION = new URL(
  "../../supabase/migrations/20261224000000_captain_team_consistency.sql",
  import.meta.url
);

class Rollback extends Error {}

/** Replays the migration over rows from before it, then undoes everything. */
async function replayOver(
  url: string,
  arrange: (sql: TransactionSQL) => Promise<unknown>
): Promise<Map<string, string | null>> {
  const db = new SQL(url, { max: 1 });
  const teams = new Map<string, string | null>();
  try {
    await db.begin(async (sql) => {
      await sql`DROP TRIGGER IF EXISTS bingo_players_captain_on_team ON bingo_players`;
      await arrange(sql);
      await sql.unsafe(await Bun.file(MIGRATION).text());
      const rows: { rsn: string; team_id: string | null }[] =
        await sql`SELECT rsn::text, team_id FROM bingo_players WHERE bingo_id = ${bingo.id}`;
      for (const row of rows) teams.set(row.rsn, row.team_id);
      throw new Rollback();
    });
  } catch (error) {
    if (!(error instanceof Rollback)) throw error;
  } finally {
    await db.end();
  }
  return teams;
}

describe.skipIf(!dbUrl)("repair of rows from before the migration", () => {
  function mismatch(sql: TransactionSQL, status: string) {
    return sql`
      WITH b AS (UPDATE bingos SET status = ${status} WHERE id = ${bingo.id})
      UPDATE bingo_players SET captain_team_id = ${teamB.id}
      WHERE bingo_id = ${bingo.id} AND rsn = 'xena'`;
  }

  for (const status of ["draft", "active"]) {
    test(`moves a mismatched captain to their team in a ${status} bingo`, async () => {
      const teams = await replayOver(dbUrl!, async (sql) => {
        // Only one bingo may be active. The rollback undoes this too.
        await sql`UPDATE bingos SET status = 'complete' WHERE status = 'active'`;
        await mismatch(sql, status);
      });
      expect(teams.get("xena")).toBe(teamB.id);
      expect(teams.get("yuri")).toBe(teamB.id);
    });
  }

  for (const status of ["complete", "archived"]) {
    test(`does not touch a mismatched captain in a ${status} bingo`, async () => {
      const teams = await replayOver(dbUrl!, (sql) => mismatch(sql, status));
      expect(teams.get("xena")).toBe(teamA.id);
    });
  }

  test("gives a captain with no team the team they captain", async () => {
    const teams = await replayOver(
      dbUrl!,
      (sql) => sql`
        UPDATE bingo_players SET team_id = NULL, captain_team_id = ${teamB.id}
        WHERE bingo_id = ${bingo.id} AND rsn = 'xena'`
    );
    expect(teams.get("xena")).toBe(teamB.id);
  });
});
