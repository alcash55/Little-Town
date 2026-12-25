/**
 * Approve and tag take a tile id and team id from the request body. Both
 * must belong to the submission's own bingo: a tile from another event
 * would "approve" a drop that no board ever counts, and the admin would see
 * a success message for a submission that scored nothing.
 */
process.env.JWT_SECRET =
  "review-target-validation-test-secret-do-not-use-elsewhere";

import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import express from "express";
import type http from "node:http";

import { registerBingoPlayer } from "../../src/db/players.js";
import {
  getPendingSubmissions,
  getSubmissionById,
  insertPendingSubmission,
} from "../../src/db/bingoSubmissions.js";
import { errorHandler } from "../../src/middleware/errorHandler.js";
import adminRoutes from "../../src/routes/admin.js";
import {
  getLocalStackConfig,
  columnExists,
  insertTestBingo,
  insertTestTeam,
  insertTestTile,
  insertTestUser,
  deleteTestBingo,
  deleteTestUser,
  signTestToken,
  jsonRequest,
  startTestServer,
  uniqueSuffix,
  type BingoRow,
  type BingoTeamRow,
  type TestUser,
} from "./helpers.js";

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[review-target-validation.test.ts] skipping: ${stack.reason}`);
}
const hasPlayerIdColumn = stack.reachable
  ? await columnExists("bingo_submissions", "player_id")
  : false;
const suite = stack.reachable && hasPlayerIdColumn;

const createdBingoIds: string[] = [];
let admin: TestUser | undefined;
let server: http.Server | undefined;
let port = 0;

async function newPendingSubmission(bingoId: string): Promise<string> {
  const discordMessageId = `msg-${uniqueSuffix()}`;
  await insertPendingSubmission({
    bingoId,
    discordMessageId,
    imagePath: `test/${discordMessageId}.png`,
  });
  const row = (await getPendingSubmissions(bingoId)).find(
    (s) => s.discord_message_id === discordMessageId
  );
  if (!row) throw new Error("fixture: inserted submission not pending");
  return row.id;
}

beforeAll(async () => {
  if (!suite) return;
  const app = express();
  app.use(express.json());
  app.use("/api/admin", adminRoutes);
  app.use(errorHandler);
  ({ server, port } = await startTestServer(app));
  admin = await insertTestUser("admin", "TargetValidation");
});

afterAll(async () => {
  server?.close();
  if (!stack.reachable) return;
  await Promise.all(
    createdBingoIds.map((id) => deleteTestBingo(id).catch(() => undefined))
  );
  if (admin) await deleteTestUser(admin.id);
});

describe.skipIf(!suite)("review routes reject another bingo's ids", () => {
  let bingo: BingoRow;
  let team: BingoTeamRow;
  let tileId: string;
  let playerId: string;
  let foreignTileId: string;
  let foreignTeamId: string;
  let foreignPlayerId: string;

  test("fixtures: two bingos, each with team, tile and player", async () => {
    bingo = await insertTestBingo(`test-target-a-${uniqueSuffix()}`);
    createdBingoIds.push(bingo.id);
    team = await insertTestTeam(bingo.id, `Team ${uniqueSuffix()}`);
    tileId = (
      await insertTestTile(bingo.id, { type: "Drops", task: "Own Drop" })
    ).id;
    playerId = (
      await registerBingoPlayer(bingo.id, `OwnPlayer${uniqueSuffix()}`, team.id)
    ).id;

    const other = await insertTestBingo(`test-target-b-${uniqueSuffix()}`);
    createdBingoIds.push(other.id);
    const otherTeam = await insertTestTeam(other.id, `Other ${uniqueSuffix()}`);
    foreignTeamId = otherTeam.id;
    foreignTileId = (
      await insertTestTile(other.id, { type: "Drops", task: "Foreign Drop" })
    ).id;
    foreignPlayerId = (
      await registerBingoPlayer(
        other.id,
        `ForeignPlayer${uniqueSuffix()}`,
        otherTeam.id
      )
    ).id;
  });

  async function expectStillPending(id: string): Promise<void> {
    const row = await getSubmissionById(id);
    expect(row?.status).toBe("pending");
    expect(row?.tile_id).toBeNull();
    expect(row?.team_id).toBeNull();
  }

  test("approve with a tile from another bingo -> 400, submission untouched", async () => {
    const id = await newPendingSubmission(bingo.id);
    const res = await jsonRequest(
      port,
      "POST",
      `/api/admin/bingo/screenshots/${id}/approve`,
      {
        token: signTestToken(admin!),
        body: { tileId: foreignTileId, teamId: team.id, playerId },
      }
    );
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/tile/i);
    await expectStillPending(id);
  });

  test("approve with a nonexistent tile id -> 400, not a 500", async () => {
    const id = await newPendingSubmission(bingo.id);
    const res = await jsonRequest(
      port,
      "POST",
      `/api/admin/bingo/screenshots/${id}/approve`,
      {
        token: signTestToken(admin!),
        body: { tileId: "not-a-uuid", teamId: team.id, playerId },
      }
    );
    expect(res.status).toBe(400);
    await expectStillPending(id);
  });

  test("approve with a team and player from another bingo -> 400, submission untouched", async () => {
    const id = await newPendingSubmission(bingo.id);
    const res = await jsonRequest(
      port,
      "POST",
      `/api/admin/bingo/screenshots/${id}/approve`,
      {
        token: signTestToken(admin!),
        body: {
          tileId,
          teamId: foreignTeamId,
          playerId: foreignPlayerId,
        },
      }
    );
    expect(res.status).toBe(400);
    await expectStillPending(id);
  });

  test("tag with a tile from another bingo -> 400, submission untouched", async () => {
    const id = await newPendingSubmission(bingo.id);
    const res = await jsonRequest(
      port,
      "PATCH",
      `/api/admin/bingo/screenshots/${id}/tag`,
      {
        token: signTestToken(admin!),
        body: { tileId: foreignTileId, teamId: team.id },
      }
    );
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/tile/i);
    await expectStillPending(id);
  });

  test("tag with a team from another bingo -> 400, submission untouched", async () => {
    const id = await newPendingSubmission(bingo.id);
    const res = await jsonRequest(
      port,
      "PATCH",
      `/api/admin/bingo/screenshots/${id}/tag`,
      {
        token: signTestToken(admin!),
        body: { tileId, teamId: foreignTeamId },
      }
    );
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/team/i);
    await expectStillPending(id);
  });

  test("approve and tag with this bingo's own ids still work", async () => {
    const taggedId = await newPendingSubmission(bingo.id);
    const tagRes = await jsonRequest(
      port,
      "PATCH",
      `/api/admin/bingo/screenshots/${taggedId}/tag`,
      { token: signTestToken(admin!), body: { tileId, teamId: team.id } }
    );
    expect(tagRes.status).toBe(200);

    const approvedId = await newPendingSubmission(bingo.id);
    const approveRes = await jsonRequest(
      port,
      "POST",
      `/api/admin/bingo/screenshots/${approvedId}/approve`,
      {
        token: signTestToken(admin!),
        body: { tileId, teamId: team.id, playerId },
      }
    );
    expect(approveRes.status).toBe(200);
  });
});
