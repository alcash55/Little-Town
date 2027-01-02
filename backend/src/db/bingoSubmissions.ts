import { getDb } from "./client.js";
import { AppError } from "../middleware/errorHandler.js";

// -------------------------------------------------------
// Types
// -------------------------------------------------------

export type SubmissionStatus = "pending" | "approved" | "rejected";

export interface BingoSubmission {
  id: string;
  bingo_id: string;
  tile_id: string | null;
  team_id: string | null;
  submitted_by: string | null;
  // uuid FK -> bingo_players.id, nullable (contract 1, migration owned by
  // data-engineer). Not selected explicitly except where noted below, so
  // rows read via `.select("*")` degrade to `undefined` (not `null`) until
  // the column exists — callers that branch on it should use `?? null`.
  player_id: string | null;
  screenshot_url: string | null;
  status: SubmissionStatus;
  notes: string | null;
  discord_message_id: string | null;
  image_path: string | null;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
}

// Private storage bucket created by the 20260708000000_screenshot_submissions.sql
// migration — service_role-only access (see 20260707000000_service_role_grants.sql).
export const SCREENSHOTS_BUCKET = "screenshots";
const SIGNED_URL_TTL_SECONDS = 300; // 5 minutes — just long enough to render in the admin UI

// -------------------------------------------------------
// Discord ingest
// -------------------------------------------------------

/**
 * Used by the Discord ingest service to avoid re-downloading/re-uploading an
 * attachment it has already processed (bot re-scans the last 100 messages on
 * every startup).
 */
export async function submissionExistsByDiscordMessageId(
  discordMessageId: string
): Promise<boolean> {
  const { data, error } = await getDb()
    .from("bingo_submissions")
    .select("id")
    .eq("discord_message_id", discordMessageId)
    .maybeSingle();

  if (error)
    throw new Error(
      `Failed to check for existing submission: ${error.message}`
    );
  return data !== null;
}

/**
 * Inserts a new pending submission from the Discord ingest service.
 * Uses ignoreDuplicates on discord_message_id so a race between the
 * startup backfill and a live message event (or a concurrent re-scan)
 * can't create duplicate rows for the same Discord message/attachment.
 */
export async function insertPendingSubmission(input: {
  bingoId: string;
  discordMessageId: string;
  imagePath: string;
  notes?: string;
}): Promise<void> {
  const { error } = await getDb()
    .from("bingo_submissions")
    .upsert(
      {
        bingo_id: input.bingoId,
        discord_message_id: input.discordMessageId,
        image_path: input.imagePath,
        notes: input.notes ?? null,
        status: "pending",
      },
      { onConflict: "discord_message_id", ignoreDuplicates: true }
    );

  if (error) throw new Error(`Failed to insert submission: ${error.message}`);
}

// -------------------------------------------------------
// Admin review
// -------------------------------------------------------

/**
 * Pending submissions for a bingo, oldest first (review queue order).
 */
export async function getPendingSubmissions(
  bingoId: string
): Promise<BingoSubmission[]> {
  const { data, error } = await getDb()
    .from("bingo_submissions")
    .select("*")
    .eq("bingo_id", bingoId)
    .eq("status", "pending")
    .order("created_at", { ascending: true });

  if (error)
    throw new Error(`Failed to get pending submissions: ${error.message}`);
  return (data ?? []) as BingoSubmission[];
}

/**
 * Count-only variant of getPendingSubmissions (TEAM-BRIEF.md Sprint 15,
 * Track A) — feeds GET /api/admin/bingo/latest's `pendingScreenshots` and
 * the lifecycle service's "still has pending submissions at transition time"
 * check, neither of which need the full rows. `head: true` skips returning
 * any rows at all, just the count.
 */
export async function countPendingSubmissions(
  bingoId: string
): Promise<number> {
  const { count, error } = await getDb()
    .from("bingo_submissions")
    .select("id", { count: "exact", head: true })
    .eq("bingo_id", bingoId)
    .eq("status", "pending");

  if (error)
    throw new Error(`Failed to count pending submissions: ${error.message}`);
  return count ?? 0;
}

/**
 * Approved submissions with NO player attribution, oldest-approved first —
 * the admin-facing worklist for the backfill path (bug-report investigation,
 * H1). Feeds GET /bingo/screenshots/unattributed, which the ScreenshotSubmission
 * page's "Needs Player Attribution" section lists alongside the pending
 * queue, each with a player picker calling PATCH .../attribute.
 *
 * Restricted to Drops-type tiles (TEAM-BRIEF.md Sprint 13, Track A item 3):
 * under the new hiscores-auto-verify model, a Kill Count/Experience tile's
 * completion is 100% engine-computed and never reads player_id at all — an
 * old approved submission missing attribution on one of those tiles (e.g. a
 * legacy ToA row from before it became trackable) is scoring-irrelevant, so
 * it must not inflate this worklist/the overview's attribution-gap banner.
 * Two-step (drops tile ids for this bingo, then submissions scoped to them)
 * rather than a join — same shape as getTeamStats' equivalent filter.
 */
export async function getApprovedSubmissionsMissingAttribution(
  bingoId: string
): Promise<BingoSubmission[]> {
  const db = getDb();

  const { data: dropsTiles, error: tilesError } = await db
    .from("bingo_board_tiles")
    .select("id")
    .eq("bingo_id", bingoId)
    .eq("type", "Drops");
  if (tilesError)
    throw new Error(`Failed to get drops tiles: ${tilesError.message}`);

  const dropsTileIds = ((dropsTiles ?? []) as Array<{ id: string }>).map(
    (t) => t.id
  );
  if (!dropsTileIds.length) return [];

  const { data, error } = await db
    .from("bingo_submissions")
    .select("*")
    .eq("bingo_id", bingoId)
    .eq("status", "approved")
    .is("player_id", null)
    .in("tile_id", dropsTileIds)
    .order("reviewed_at", { ascending: true });

  if (error)
    throw new Error(
      `Failed to get unattributed approved submissions: ${error.message}`
    );
  return (data ?? []) as BingoSubmission[];
}

export async function getSubmissionById(
  id: string
): Promise<BingoSubmission | null> {
  const { data, error } = await getDb()
    .from("bingo_submissions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(`Failed to get submission: ${error.message}`);
  return data as BingoSubmission | null;
}

/**
 * Validates a screenshot-approval `playerId` against the submission's bingo
 * roster (contract 2). Pure over the passed-in roster so it's unit-testable
 * without a DB — route handlers supply the roster via `getBingoPlayers()`.
 * A player who left the team during the bingo is accepted too, for a drop they
 * got before the move.
 * Returns null when valid (including `playerId` omitted entirely); an error
 * message otherwise.
 */
export function validateApprovalPlayerId(
  playerId: string | undefined,
  teamId: string,
  roster: Array<{
    id: string;
    team_id: string | null;
    formerTeamIds?: string[];
  }>
): string | null {
  if (playerId === undefined) return null;
  const player = roster.find((p) => p.id === playerId);
  if (
    !player ||
    (player.team_id !== teamId && !player.formerTeamIds?.includes(teamId))
  ) {
    return "playerId must be a registered player on the given team";
  }
  return null;
}

/**
 * Checks that a reviewer-supplied tile and team belong to the submission's
 * own bingo. Ids are compared in JS against that bingo's rows rather than
 * queried by id, so a malformed id is a clean "not found" instead of a
 * Postgres uuid cast error. Returns null when both are valid.
 */
export async function validateSubmissionTarget(
  bingoId: string,
  tileId: string,
  teamId: string
): Promise<string | null> {
  const db = getDb();
  const [tiles, teams] = await Promise.all([
    db.from("bingo_board_tiles").select("id").eq("bingo_id", bingoId),
    db.from("bingo_teams").select("id").eq("bingo_id", bingoId),
  ]);
  if (tiles.error) throw new Error(tiles.error.message);
  if (teams.error) throw new Error(teams.error.message);

  if (!(tiles.data ?? []).some((t) => t.id === tileId)) {
    return "tileId must be a tile on this submission's bingo board";
  }
  if (!(teams.data ?? []).some((t) => t.id === teamId)) {
    return "teamId must be a team in this submission's bingo";
  }
  return null;
}

export interface DropSubmissionAttribution {
  tile_id: string;
  player_id: string | null;
  status: SubmissionStatus;
}

/**
 * Builds `dropStatus[rsn][tileTask] = 'approved' | 'pending'` for
 * `/my-team-data`. Attribution is via `player_id` (a bingo_players.id) —
 * NOT `submitted_by`, which is a users FK unrelated to team roster
 * membership (contract 5). 'approved' wins over 'pending' for the same
 * rsn+tile. Pure over its inputs so it's unit-testable without a DB.
 */
export function buildDropStatusByRsn(
  submissions: DropSubmissionAttribution[],
  playerIdToRsn: Map<string, string>,
  tileIdToTask: Map<string, string>
): Record<string, Record<string, "approved" | "pending">> {
  const dropStatus: Record<string, Record<string, "approved" | "pending">> = {};
  for (const sub of submissions) {
    const rsn = sub.player_id ? playerIdToRsn.get(sub.player_id) : undefined;
    if (!rsn) continue;
    const tileTask = tileIdToTask.get(sub.tile_id);
    if (!tileTask) continue;
    if (!dropStatus[rsn]) dropStatus[rsn] = {};
    const existing = dropStatus[rsn][tileTask];
    // approved beats pending
    if (!existing || (sub.status === "approved" && existing === "pending")) {
      dropStatus[rsn][tileTask] = sub.status as "approved" | "pending";
    }
  }
  return dropStatus;
}

/**
 * Builds the `tiles[]` list for `GET /api/bingo/board` (TEAM-BRIEF.md
 * Sprint 7, Track A item 1; broadened Sprint 13, Track A items 1-2),
 * attaching `completedByMyTeam` and `pendingByMyTeam`.
 *
 * `completedByMyTeam` is true when the tile id is present in
 * `completedTileIdsForMyTeam` — as of Sprint 13, the caller's team's slice
 * of `services/completionEngine.ts`'s `computeBingoCompletion` result
 * (auto-verified Kill Count/Experience OR an approved Drops submission,
 * deduped by construction — see that module's header comment). Previously
 * this was a raw approved-submissions-only query; the route handler now
 * computes it via the engine instead, but this function's own contract is
 * unchanged (`completedByMyTeam` = "is this tile id in the set the caller
 * passed in").
 *
 * `pendingByMyTeam` (NEW, Sprint 13, Track A item 3/contract) is true when
 * the tile id is present in `pendingTileIdsForMyTeam` — pending (not yet
 * approved/denied) `bingo_submissions` rows tagged with this tile+the
 * caller's team via PATCH .../tag (see tagPendingSubmission below; a
 * pending row has no tile_id/team_id until either tagged or approved).
 *
 * Passing `null` for either set (caller has no team) always yields `false`
 * for every tile, rather than requiring callers to special-case an empty
 * team lookup into an empty Set. Pure over its inputs so it's
 * unit-testable without a DB, mirroring buildDropStatusByRsn above. Only
 * ever reflects the caller's own team — never other teams' — since the
 * caller only ever passes in sets already scoped to `myTeamId`.
 *
 * Generic over `T` (rather than a fixed `{id,task}` shape) so callers can
 * pass in tiles already carrying extra fields — e.g. `type`/`points`/
 * `targetValue` (Sprint 8, Track A item 4) — and get them back untouched,
 * with `completedByMyTeam`/`pendingByMyTeam` merged in, instead of this
 * function silently dropping any field it doesn't know about.
 */
export function buildBoardTileCompletion<
  T extends { id: string; task: string }
>(
  tiles: T[],
  completedTileIdsForMyTeam: Set<string> | null,
  pendingTileIdsForMyTeam: Set<string> | null = null
): Array<T & { completedByMyTeam: boolean; pendingByMyTeam: boolean }> {
  return tiles.map((tile) => ({
    ...tile,
    completedByMyTeam: completedTileIdsForMyTeam?.has(tile.id) ?? false,
    pendingByMyTeam: pendingTileIdsForMyTeam?.has(tile.id) ?? false,
  }));
}

/**
 * Review writes must only move a row that is still 'pending'. The routes
 * check status first, but two admins on the same queue item both pass that
 * check; this makes the UPDATE itself the guard so the loser gets a 409
 * instead of overwriting the winner's decision.
 */
function notPendingError(id: string): AppError {
  return new AppError(
    `Submission ${id} is no longer pending, so it cannot be reviewed again`,
    409,
    "SUBMISSION_NOT_PENDING"
  );
}

export async function approveSubmission(
  id: string,
  input: {
    tileId: string;
    teamId: string;
    playerId?: string;
    reviewedBy?: string;
  }
): Promise<BingoSubmission> {
  const { data, error } = await getDb()
    .from("bingo_submissions")
    .update({
      status: "approved",
      tile_id: input.tileId,
      team_id: input.teamId,
      // Only touch player_id when the caller explicitly passed one (including
      // `undefined` intentionally omits the key rather than nulling out an
      // existing attribution on re-approve-style calls).
      ...(input.playerId !== undefined ? { player_id: input.playerId } : {}),
      reviewed_by: input.reviewedBy ?? null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (error)
    throw new Error(`Failed to approve submission: ${error.message}`);
  if (!data) throw notPendingError(id);
  return data as BingoSubmission;
}

/**
 * Sets tile_id/team_id on a submission that is STILL PENDING, without
 * touching its status — the missing piece that makes `pendingByMyTeam`
 * (TEAM-BRIEF.md Sprint 13, Track A contract 1) meaningful: previously
 * tile_id/team_id were only ever written at the moment a submission
 * transitioned pending -> approved (approveSubmission), so there was no way
 * for GET /api/bingo/board to know which team/tile a still-pending
 * submission belongs to. Called by PATCH .../tag as an admin works through
 * the review queue's tile/team pickers, before deciding approve/deny — see
 * that route's doc comment in routes/admin.ts for the full rationale.
 * Always overwrites (same semantics as approveSubmission's own tile_id/
 * team_id write) so re-tagging before a final decision is a normal, safe
 * operation. The UPDATE only matches a 'pending' row and throws a 409
 * AppError otherwise, so a tag that loses a race with an approval cannot
 * move the approved row to another tile.
 */
export async function tagPendingSubmission(
  id: string,
  input: { tileId: string; teamId: string }
): Promise<BingoSubmission> {
  const { data, error } = await getDb()
    .from("bingo_submissions")
    .update({ tile_id: input.tileId, team_id: input.teamId })
    .eq("id", id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (error) throw new Error(`Failed to tag submission: ${error.message}`);
  if (!data) throw notPendingError(id);
  return data as BingoSubmission;
}

/**
 * Sets/changes player_id on an ALREADY-approved submission — the backfill
 * path for the attribution gap (bug-report investigation, H1: player_id is
 * optional at approval time, defaulting to "Unassigned" in the frontend
 * picker, so a real approved completion can end up with no player-level
 * attribution anywhere). Deliberately separate from approveSubmission,
 * which only ever transitions a 'pending' row — this only ever touches an
 * already-'approved' one, so the two can't be confused. Callers should
 * validate playerId against the roster the same way approval does
 * (validateApprovalPlayerId) before calling this.
 *
 * `backfillReviewedBy` (tech-lead follow-up, same investigation): fills in
 * `reviewed_by` too, but ONLY as a gap-fill — the caller should pass it when
 * (and only when) the submission's current `reviewed_by` is already null,
 * never to overwrite a real reviewer on a normally-approved row. Exists
 * because prod turned up approved submissions with `reviewed_by` NULL (no
 * approve/deny code path can produce that for an authenticated prod caller —
 * `getAuditUserId` only omits it for the local-dev bypass user, which is
 * inert outside `NODE_ENV !== 'production'` — so those rows most likely
 * predate/bypassed the review API entirely). Since those same rows are
 * exactly the ones this backfill endpoint touches, this is a low-risk place
 * to also close the "who's accountable for this row" gap going forward,
 * without a schema change.
 */
export async function attributeApprovedSubmission(
  id: string,
  playerId: string,
  backfillReviewedBy?: string
): Promise<BingoSubmission> {
  const { data, error } = await getDb()
    .from("bingo_submissions")
    .update({
      player_id: playerId,
      ...(backfillReviewedBy !== undefined
        ? { reviewed_by: backfillReviewedBy }
        : {}),
    })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data)
    throw new Error(`Failed to attribute submission: ${error?.message}`);
  return data as BingoSubmission;
}

export async function denySubmission(
  id: string,
  input: { reviewedBy?: string }
): Promise<BingoSubmission> {
  const { data, error } = await getDb()
    .from("bingo_submissions")
    .update({
      status: "rejected",
      reviewed_by: input.reviewedBy ?? null,
      reviewed_at: new Date().toISOString(),
    })
    .eq("id", id)
    .eq("status", "pending")
    .select("*")
    .maybeSingle();

  if (error) throw new Error(`Failed to deny submission: ${error.message}`);
  if (!data) throw notPendingError(id);
  return data as BingoSubmission;
}

/**
 * Deletes every screenshot object for a bingo from the private `screenshots`
 * bucket (TEAM-BRIEF.md Sprint 17, contract A2) — the one piece of A2's
 * delete that Postgres's FK cascade genuinely cannot reach: ON DELETE
 * CASCADE only ever removes rows, never storage.objects, so deleting a
 * bingo's rows alone leaves every uploaded screenshot orphaned in the
 * bucket forever.
 *
 * Every object in this bucket is uploaded under a `${bingoId}/...` path
 * (see discordScreenshots.ts's uploadAttachment / uploadImgurImage), so
 * listing by that prefix finds every object for this bingo directly —
 * deliberately NOT by reading `image_path` off `bingo_submissions` rows,
 * because that table may already be gone (this can safely run before OR
 * after `deleteBingoRow` — call order doesn't matter).
 *
 * `.storage.list()` is paginated; this loops requesting the same
 * (un-offset) page after each batch removal, since removing the objects
 * just listed naturally brings the next batch to the front — no manual
 * offset bookkeeping, and no risk of skipping an object a naive
 * increasing-offset loop could hit if the bucket is being listed and
 * mutated at the same time. Expected volume is tens to low hundreds of
 * screenshots per bingo event, well within a handful of page fetches.
 *
 * Returns the number of objects actually removed (0 if the bingo never had
 * any screenshots, or the bucket doesn't exist yet in a fresh local stack).
 */
const SCREENSHOT_PURGE_PAGE_SIZE = 100;

export async function purgeBingoScreenshots(bingoId: string): Promise<number> {
  const db = getDb();
  let purged = 0;

  for (;;) {
    const { data: page, error: listError } = await db.storage
      .from(SCREENSHOTS_BUCKET)
      .list(bingoId, {
        limit: SCREENSHOT_PURGE_PAGE_SIZE,
        sortBy: { column: "name", order: "asc" },
      });

    if (listError) {
      throw new Error(
        `Failed to list screenshots for bingo ${bingoId}: ${listError.message}`
      );
    }
    if (!page || page.length === 0) break;

    const paths = page.map((object) => `${bingoId}/${object.name}`);
    const { data: removed, error: removeError } = await db.storage
      .from(SCREENSHOTS_BUCKET)
      .remove(paths);

    if (removeError) {
      throw new Error(
        `Failed to purge screenshots for bingo ${bingoId}: ${removeError.message}`
      );
    }
    purged += removed?.length ?? paths.length;

    if (page.length < SCREENSHOT_PURGE_PAGE_SIZE) break;
  }

  return purged;
}

/**
 * Short-lived signed URL for a screenshot in the private `screenshots`
 * bucket. Returns null (instead of throwing) on failure so a single bad
 * row doesn't take down the whole pending list.
 */
export async function getSignedScreenshotUrl(
  imagePath: string
): Promise<string | null> {
  const { data, error } = await getDb()
    .storage.from(SCREENSHOTS_BUCKET)
    .createSignedUrl(imagePath, SIGNED_URL_TTL_SECONDS);

  if (error || !data) {
    console.error(
      `[bingoSubmissions] Failed to sign URL for "${imagePath}": ${error?.message}`
    );
    return null;
  }
  return data.signedUrl;
}
