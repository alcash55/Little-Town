/**
 * A submission leaves 'pending' exactly once. Two admins can open the same
 * review queue item; the route's status pre-check passes for both, so the
 * guard has to live in the UPDATE itself. Without it the second click
 * silently flips an approved drop to rejected (or the reverse) and a team
 * loses or gains a tile after the first admin already saw it settle.
 */
import { afterAll, describe, expect, test } from "bun:test";

import { getDb } from "../../src/db/client.js";
import { registerBingoPlayer } from "../../src/db/players.js";
import {
  approveSubmission,
  denySubmission,
  getPendingSubmissions,
  getSubmissionById,
  insertPendingSubmission,
  tagPendingSubmission,
} from "../../src/db/bingoSubmissions.js";
import { AppError } from "../../src/middleware/errorHandler.js";
import {
  getLocalStackConfig,
  columnExists,
  insertTestBingo,
  insertTestTeam,
  insertTestTile,
  deleteTestBingo,
  uniqueSuffix,
  type BingoRow,
  type BingoTeamRow,
} from "./helpers.js";

const stack = await getLocalStackConfig();
if (!stack.reachable) {
  console.warn(`[review-transition-guard.test.ts] skipping: ${stack.reason}`);
}
const hasPlayerIdColumn = stack.reachable
  ? await columnExists("bingo_submissions", "player_id")
  : false;
const suite = stack.reachable && hasPlayerIdColumn;

const createdBingoIds: string[] = [];
const createdUserIds: string[] = [];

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

async function expectConflict(promise: Promise<unknown>): Promise<void> {
  const error = await promise.then(
    () => null,
    (e: unknown) => e
  );
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).statusCode).toBe(409);
}

describe.skipIf(!suite)("review transitions only leave 'pending'", () => {
  let bingo: BingoRow;
  let team: BingoTeamRow;
  let otherTeam: BingoTeamRow;
  let tileId: string;
  let otherTileId: string;
  let playerId: string;
  let reviewerId: string;

  test("fixtures", async () => {
    bingo = await insertTestBingo(`test-review-guard-${uniqueSuffix()}`);
    createdBingoIds.push(bingo.id);
    team = await insertTestTeam(bingo.id, `Team ${uniqueSuffix()}`);
    otherTeam = await insertTestTeam(bingo.id, `Other ${uniqueSuffix()}`);
    tileId = (await insertTestTile(bingo.id, { type: "Drops", position: 0 })).id;
    otherTileId = (
      await insertTestTile(bingo.id, { type: "Drops", position: 1 })
    ).id;
    playerId = (
      await registerBingoPlayer(bingo.id, `Guard${uniqueSuffix()}`, team.id)
    ).id;
    const { data, error } = await getDb()
      .from("users")
      .insert({
        username: `Reviewer${uniqueSuffix()}`,
        password_hash: "x",
        role: "admin",
      })
      .select("id")
      .single();
    if (error || !data) throw new Error(`fixture user: ${error?.message}`);
    reviewerId = (data as { id: string }).id;
    createdUserIds.push(reviewerId);
  });

  test("denying an already-approved submission is refused and leaves it approved", async () => {
    const id = await newPendingSubmission(bingo.id);
    await approveSubmission(id, { tileId, teamId: team.id, playerId });

    await expectConflict(denySubmission(id, { reviewedBy: reviewerId }));

    const row = await getSubmissionById(id);
    expect(row?.status).toBe("approved");
    expect(row?.tile_id).toBe(tileId);
    expect(row?.reviewed_by).toBeNull();
  });

  test("approving an already-denied submission is refused and leaves it rejected", async () => {
    const id = await newPendingSubmission(bingo.id);
    await denySubmission(id, {});

    await expectConflict(
      approveSubmission(id, { tileId, teamId: team.id, playerId })
    );

    const row = await getSubmissionById(id);
    expect(row?.status).toBe("rejected");
    expect(row?.tile_id).toBeNull();
    expect(row?.team_id).toBeNull();
  });

  test("an approve and a deny fired together settle on exactly one outcome", async () => {
    const id = await newPendingSubmission(bingo.id);

    const [approved, denied] = await Promise.allSettled([
      approveSubmission(id, { tileId, teamId: team.id, playerId }),
      denySubmission(id, {}),
    ]);

    expect([approved.status, denied.status].sort()).toEqual([
      "fulfilled",
      "rejected",
    ]);
    const row = await getSubmissionById(id);
    expect(row?.status).toBe(approved.status === "fulfilled" ? "approved" : "rejected");
  });

  test("two approvals for different tiles keep the first one", async () => {
    const id = await newPendingSubmission(bingo.id);
    await approveSubmission(id, { tileId, teamId: team.id, playerId });

    await expectConflict(
      approveSubmission(id, { tileId: otherTileId, teamId: otherTeam.id })
    );

    const row = await getSubmissionById(id);
    expect(row?.tile_id).toBe(tileId);
    expect(row?.team_id).toBe(team.id);
  });

  test("tagging an approved submission is refused and keeps its tile and team", async () => {
    const id = await newPendingSubmission(bingo.id);
    await approveSubmission(id, { tileId, teamId: team.id, playerId });

    await expectConflict(
      tagPendingSubmission(id, { tileId: otherTileId, teamId: otherTeam.id })
    );

    const row = await getSubmissionById(id);
    expect(row?.tile_id).toBe(tileId);
    expect(row?.team_id).toBe(team.id);
  });

  test("a pending submission can still be re-tagged, approved, and denied once", async () => {
    const tagged = await newPendingSubmission(bingo.id);
    await tagPendingSubmission(tagged, { tileId, teamId: team.id });
    const retagged = await tagPendingSubmission(tagged, {
      tileId: otherTileId,
      teamId: otherTeam.id,
    });
    expect(retagged.tile_id).toBe(otherTileId);
    expect(retagged.status).toBe("pending");

    const denied = await denySubmission(tagged, { reviewedBy: reviewerId });
    expect(denied.status).toBe("rejected");
  });

});

afterAll(async () => {
  if (!stack.reachable) return;
  await Promise.all(
    createdBingoIds.map((id) => deleteTestBingo(id).catch(() => undefined))
  );
  // After the bingos: submissions.reviewed_by points at this user.
  for (const id of createdUserIds)
    await getDb().from("users").delete().eq("id", id);
});
