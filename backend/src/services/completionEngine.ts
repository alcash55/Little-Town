/**
 * The single tile-completion engine (TEAM-BRIEF.md Sprint 13, Track A item
 * 1-2 — "one completion engine, one source of truth"). Every route that
 * used to compute "is this tile done for this team" its own way
 * (GET /api/bingo/board's completedByMyTeam, GET /api/admin/bingo/team-stats,
 * GET /api/bingo/my-team-data's per-tile display) now goes through
 * `computeBingoCompletion` below instead of re-deriving it.
 *
 * Product model this sprint (Alex, frozen — see TEAM-BRIEF.md "Product
 * decisions"):
 *
 *   - Kill Count and Experience tiles are 100% hiscore-driven: a team
 *     completes one when the SUM of its members' (current − start) deltas
 *     for the matched skill/activity reaches the tile's target_value.
 *     Screenshots/approvals are NEVER consulted for these tile types,
 *     regardless of what's sitting in bingo_submissions — this is what
 *     makes the per-team-per-tile dedupe rule trivially true: prod has two
 *     legacy approved ToA submissions from before ToA became trackable;
 *     once ToA's task resolves to a hiscore activity, those rows are simply
 *     never read by this engine, so they can't double-count against the
 *     auto-verified total no matter how many of them exist.
 *   - Drops tiles are still 100% submission-driven: a team completes one
 *     when it has >=1 APPROVED bingo_submissions row for that tile+team.
 *   - A trackable tile (Kill Count/Experience) whose `task` text doesn't
 *     normalize-match any name in the OSRS hiscores skill/activity
 *     vocabulary NEVER auto-completes for anyone — it's reported in
 *     `unresolvableTiles` instead so an admin can fix the task text via the
 *     Board Builder. No submission-based fallback exists for these (by
 *     design — see the dedupe note above).
 *
 * Side accounts: a player's side-account snapshot deltas ARE summed into
 * their contribution (recommendation adopted per TEAM-BRIEF.md item 1 — a
 * side account is the same real person's gains, and per-side-account start/
 * current snapshots already exist via services/sideAccountSnapshots.ts).
 *
 * Two layers:
 *   - Pure math (normalizeTaskText, resolveTileMetric, computeCompletion,
 *     ...) — no DB access, fully unit-testable.
 *   - `computeBingoCompletion` — the DB-touching orchestrator every route
 *     calls: a fixed number of bulk queries (players+snapshots, side
 *     accounts, side-account snapshots, approved Drops submissions),
 *     independent of team/player/tile counts at this app's scale (TEAM-
 *     BRIEF.md item 6 — no caching/materialization this sprint).
 */
import { getDb } from "../db/client.js";
import {
  getAllPlayerSnapshots,
  getAllSideAccounts,
  getSideAccountSnapshotsBulk,
  type BingoPlayer,
  type PlayerSnapshot,
} from "../db/players.js";
import { getTeamChanges, type TeamChangeScores } from "../db/teamChanges.js";

// -------------------------------------------------------
// Types
// -------------------------------------------------------

export type TileType = "Kill Count" | "Experience" | "Drops";

export interface EngineTile {
  id: string;
  task: string;
  type: TileType;
  points: number;
  targetValue: number | null;
}

export interface SnapshotLike {
  skills: Array<{ name: string; xp: number }>;
  activities: Array<{ name: string; kc: number }>;
}

export interface AccountSnapshots {
  start: SnapshotLike | null;
  current: SnapshotLike | null;
  /**
   * This account's scores each time the player left a team, oldest first.
   * `teamId` is the team they left, or null when it no longer exists.
   */
  teamChanges?: Array<{ teamId: string | null; scores: SnapshotLike | null }>;
}

export interface EnginePlayer {
  playerId: string;
  teamId: string | null;
  /** [mainAccount, ...sideAccounts] — every account's delta is summed for this player. */
  accounts: AccountSnapshots[];
}

export interface ResolvedMetric {
  kind: "skill" | "activity";
  normalizedName: string;
}

export interface HiscoreVocab {
  skillNames: Set<string>;
  activityNames: Set<string>;
}

export interface UnresolvableTile {
  id: string;
  task: string;
  type: TileType;
}

export interface CompletionResult {
  /**
   * teamId -> set of tile ids counted complete for that team. Kill
   * Count/Experience tiles land here purely from the hiscore math; Drops
   * tiles land here from >=1 approved submission for that team+tile. A tile
   * id is NEVER added twice for the same team by two different paths (see
   * the dedupe note in the file header) — each tile type only ever
   * contributes via exactly one path.
   */
  completedTileIdsByTeam: Map<string, Set<string>>;
  /** teamId -> tileId -> summed numeric progress. Kill Count/Experience tiles only. */
  progressByTeamAndTile: Map<string, Map<string, number>>;
  /** teamId -> sum of points for that team's tiles in completedTileIdsByTeam. */
  totalPointsByTeam: Map<string, number>;
  /** Trackable tiles whose task couldn't be matched to a hiscore metric — never auto-complete for anyone. */
  unresolvableTiles: UnresolvableTile[];
}

// -------------------------------------------------------
// Pure math — no DB access, unit-testable in isolation.
// -------------------------------------------------------

/**
 * Case/whitespace normalization for task-text <-> hiscore-name matching.
 * Board tile tasks come from the BoardBuilder's autocomplete, itself fed by
 * the same OSRS hiscore skill/activity vocabulary this engine matches
 * against — both now come straight from the real hiscores API
 * (services/hiscoreVocab.ts, TEAM-BRIEF.md Sprint 16, Track B item 1), so
 * exact-after-normalization is expected to cover real boards — this
 * deliberately does NOT strip punctuation or do fuzzy matching, both of
 * which risk silently matching the wrong metric. See
 * HISCORE_NAME_ALIASES below for the narrow legacy-data exception.
 */
export function normalizeTaskText(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Builds the set of valid (normalized) skill/activity names from whatever
 * snapshot data is available across the whole bingo. Every OSRS account
 * returns the same fixed skill/activity name list from the hiscores lite
 * API (only the values differ), so any player's snapshot is authoritative
 * vocabulary — building the union across all of them (rather than picking
 * one arbitrarily) just makes this robust to a single player's snapshot
 * being incomplete/absent.
 */
export function buildHiscoreVocab(players: EnginePlayer[]): HiscoreVocab {
  const skillNames = new Set<string>();
  const activityNames = new Set<string>();
  for (const player of players) {
    for (const account of player.accounts) {
      for (const snapshot of [account.start, account.current]) {
        if (!snapshot) continue;
        for (const skill of snapshot.skills)
          skillNames.add(normalizeTaskText(skill.name));
        for (const activity of snapshot.activities)
          activityNames.add(normalizeTaskText(activity.name));
      }
    }
  }
  return { skillNames, activityNames };
}

/**
 * Fallback name translation for tile task text that predates TEAM-BRIEF.md
 * Sprint 16, Track B ("one vocabulary, not two"). Before that sprint, the
 * Board Builder's autocomplete was fed by a scrape of the RS3 wiki
 * (services/scrapeWiki.ts, since removed) — which offered two spellings
 * the real OSRS hiscores API never returns. An admin who picked one of
 * these from the autocomplete got a tile whose task text could never
 * match a real hiscore name, so it could never auto-complete.
 *
 * Sprint 16 makes the hiscores API (services/hiscoreVocab.ts) the sole
 * source for the Board Builder's vocabulary going forward, so a NEWLY
 * authored tile cannot hit this again — every name it can offer is now a
 * name this engine can already resolve directly, no alias needed. This
 * table exists only to translate task text on tiles that were already
 * created under the old (wrong) vocabulary before that fix landed. It is a
 * fallback for known legacy data, not the resolution mechanism — do not add
 * speculative entries here for names that were never actually offered.
 *
 * Keys and values are pre-normalized (normalizeTaskText'd) so lookups can
 * compare directly against already-normalized task text/vocab members.
 *
 * Verified 2026-07-28 against a live snapshot: these were the only 2
 * divergences across all 115 skill+activity names.
 */
export const HISCORE_NAME_ALIASES: Record<string, string> = {
  runecrafting: "runecraft",
  "cal'varion": "calvar'ion",
};

/**
 * Maps a tile's task text to a hiscore metric. Drops tiles never resolve
 * (they're never trackable — contract 2). Tries an exact (normalized)
 * match against `vocab` first; if that fails, tries the legacy alias table
 * above as a fallback for tiles authored before Sprint 16 Track B. Returns
 * null for a trackable tile whose task doesn't resolve either way — the
 * tile then belongs in `unresolvableTiles` and never auto-completes.
 */
export function resolveTileMetric(
  tile: Pick<EngineTile, "task" | "type">,
  vocab: HiscoreVocab
): ResolvedMetric | null {
  if (tile.type === "Drops") return null;
  const normalizedName = normalizeTaskText(tile.task);
  const names =
    tile.type === "Experience" ? vocab.skillNames : vocab.activityNames;
  const kind = tile.type === "Experience" ? "skill" : "activity";

  if (names.has(normalizedName)) return { kind, normalizedName };

  const aliased = HISCORE_NAME_ALIASES[normalizedName];
  if (aliased && names.has(aliased)) return { kind, normalizedName: aliased };

  return null;
}

/** The account's value for a metric, or undefined when it is not in the snapshot. */
function metricScore(
  snapshot: SnapshotLike | null,
  metric: ResolvedMetric
): number | undefined {
  return metric.kind === "skill"
    ? snapshot?.skills.find(
        (s) => normalizeTaskText(s.name) === metric.normalizedName
      )?.xp
    : snapshot?.activities.find(
        (a) => normalizeTaskText(a.name) === metric.normalizedName
      )?.kc;
}

/**
 * One account's gains since its start snapshot, split by the team the player
 * was on when they were made. `currentTeamId` gets the gains since the last
 * team change. Gains made without a team count for the next team they join.
 *
 * A metric missing from the start or current snapshot gains nothing. Hiscores
 * report an unranked metric as -1, which counts as 0. Scores never go down, so
 * a lower value than one already seen adds nothing and takes nothing away.
 */
function accountGains(
  account: AccountSnapshots,
  metric: ResolvedMetric,
  currentTeamId: string | null
): Array<{ teamId: string | null; gain: number }> {
  const start = metricScore(account.start, metric);
  if (start === undefined || metricScore(account.current, metric) === undefined)
    return [];
  let reached = Math.max(start, 0);
  return [
    ...(account.teamChanges ?? []),
    { teamId: currentTeamId, scores: account.current },
  ].map(({ teamId, scores }) => {
    const score = Math.max(metricScore(scores, metric) ?? reached, reached);
    const gain = score - reached;
    reached = score;
    return { teamId, gain };
  });
}

/** Everything a player gained for a metric, for any team, across main + side accounts. */
export function playerMetricDelta(
  player: EnginePlayer,
  metric: ResolvedMetric
): number {
  return player.accounts
    .flatMap((account) => accountGains(account, metric, player.teamId))
    .reduce((sum, { gain }) => sum + gain, 0);
}

/** What a player gained for a metric while on `teamId`, across main + side accounts. */
export function playerTeamMetricDelta(
  player: EnginePlayer,
  teamId: string,
  metric: ResolvedMetric
): number {
  return player.accounts
    .flatMap((account) => accountGains(account, metric, player.teamId))
    .reduce((sum, g) => (g.teamId === teamId ? sum + g.gain : sum), 0);
}

/**
 * Team-total semantics (contract 1): the sum of what every player gained while
 * on this team, including players who left it since.
 */
export function teamMetricDelta(
  players: EnginePlayer[],
  teamId: string,
  metric: ResolvedMetric
): number {
  return players.reduce(
    (sum, p) => sum + playerTeamMetricDelta(p, teamId, metric),
    0
  );
}

/**
 * Pure completion computation — given tiles, every player's account
 * snapshots, the team ids to compute results for, and which team(s) have an
 * approved Drops submission per Drops tile, returns completion/progress/
 * points for every team plus the unresolvable-tile list.
 *
 * `approvedDropsTileIdsByTeam` is consulted ONLY for tiles of type "Drops"
 * — even if a caller's map happens to contain an entry for a Kill Count/
 * Experience tile id (e.g. a legacy approved submission sitting on a tile
 * that's since become trackable), it is never read for that tile. This is
 * the dedupe guarantee, enforced structurally rather than by a runtime
 * "prefer one over the other" check.
 */
export function computeCompletion(
  tiles: EngineTile[],
  players: EnginePlayer[],
  teamIds: string[],
  approvedDropsTileIdsByTeam: Map<string, Set<string>>
): CompletionResult {
  const vocab = buildHiscoreVocab(players);

  const completedTileIdsByTeam = new Map<string, Set<string>>();
  const progressByTeamAndTile = new Map<string, Map<string, number>>();
  const totalPointsByTeam = new Map<string, number>();
  for (const teamId of teamIds) {
    completedTileIdsByTeam.set(teamId, new Set());
    progressByTeamAndTile.set(teamId, new Map());
    totalPointsByTeam.set(teamId, 0);
  }

  const unresolvableTiles: UnresolvableTile[] = [];

  for (const tile of tiles) {
    if (tile.type === "Drops") {
      for (const teamId of teamIds) {
        if (!approvedDropsTileIdsByTeam.get(teamId)?.has(tile.id)) continue;
        completedTileIdsByTeam.get(teamId)!.add(tile.id);
        totalPointsByTeam.set(
          teamId,
          (totalPointsByTeam.get(teamId) ?? 0) + tile.points
        );
      }
      continue;
    }

    // Kill Count / Experience: hiscore math only, submissions never consulted.
    const metric = resolveTileMetric(tile, vocab);
    if (!metric) {
      unresolvableTiles.push({ id: tile.id, task: tile.task, type: tile.type });
      continue;
    }
    // No target set on an otherwise-resolvable tile — a board-authoring gap,
    // not a matching failure, so it's not reported as unresolvable; it just
    // never has a threshold to reach.
    if (tile.targetValue == null) continue;

    for (const teamId of teamIds) {
      const delta = teamMetricDelta(players, teamId, metric);
      progressByTeamAndTile.get(teamId)!.set(tile.id, delta);
      if (delta >= tile.targetValue) {
        completedTileIdsByTeam.get(teamId)!.add(tile.id);
        totalPointsByTeam.set(
          teamId,
          (totalPointsByTeam.get(teamId) ?? 0) + tile.points
        );
      }
    }
  }

  return {
    completedTileIdsByTeam,
    progressByTeamAndTile,
    totalPointsByTeam,
    unresolvableTiles,
  };
}

// -------------------------------------------------------
// DB-touching orchestration
// -------------------------------------------------------

function toSnapshotLike(
  snapshot: Pick<TeamChangeScores, "skills" | "activities"> | null
): SnapshotLike | null {
  if (!snapshot) return null;
  return {
    skills: (snapshot.skills ?? []) as SnapshotLike["skills"],
    activities: (snapshot.activities ?? []) as SnapshotLike["activities"],
  };
}

/**
 * teamId -> set of tile ids with >=1 APPROVED bingo_submissions row for
 * that team, restricted to `dropsTileIds`. Trackable-tile submissions
 * (legacy or otherwise) are structurally excluded by never being queried
 * here in the first place.
 */
async function getApprovedDropsTileIdsByTeam(
  bingoId: string,
  dropsTileIds: string[]
): Promise<Map<string, Set<string>>> {
  const result = new Map<string, Set<string>>();
  if (!dropsTileIds.length) return result;

  const { data, error } = await getDb()
    .from("bingo_submissions")
    .select("team_id, tile_id")
    .eq("bingo_id", bingoId)
    .eq("status", "approved")
    .in("tile_id", dropsTileIds)
    .not("team_id", "is", null);

  if (error)
    throw new Error(
      `Failed to get approved drop submissions: ${error.message}`
    );

  for (const row of (data ?? []) as Array<{
    team_id: string | null;
    tile_id: string | null;
  }>) {
    if (!row.team_id || !row.tile_id) continue;
    if (!result.has(row.team_id)) result.set(row.team_id, new Set());
    result.get(row.team_id)!.add(row.tile_id);
  }
  return result;
}

/**
 * One registered player's account snapshots (main + side), plus the display
 * metadata (`player`, raw main `start`/`current`) that `EnginePlayer` alone
 * doesn't carry. `accounts` is the same `[mainAccount, ...sideAccounts]`
 * shape `loadEnginePlayers` collapses down to — this is the richer form for
 * callers (roster/team-data routes) that need both a player's real name/
 * flags AND side-account-inclusive deltas.
 */
export interface PlayerRosterEntry {
  player: BingoPlayer;
  start: PlayerSnapshot | null;
  current: PlayerSnapshot | null;
  accounts: AccountSnapshots[];
}

/**
 * Loads every registered player's account snapshots (main + side accounts)
 * for a bingo. Fixed number of bulk queries regardless of player/side-
 * account count (TEAM-BRIEF.md item 6). Shared by `loadEnginePlayers` (the
 * engine's own bare `EnginePlayer[]` shape) and `loadPlayerRosterWithAccounts`
 * (the richer shape roster-display routes need) so both draw on the same
 * batched load instead of one of them re-querying `getAllPlayerSnapshots`.
 */
async function loadPlayerRoster(bingoId: string): Promise<PlayerRosterEntry[]> {
  const [snapshotRows, sideAccountsByPlayer, changesByPlayer] = await Promise.all([
    getAllPlayerSnapshots(bingoId),
    getAllSideAccounts(bingoId),
    getTeamChanges(bingoId),
  ]);

  const allSideAccountIds = Object.values(sideAccountsByPlayer).flatMap(
    (accounts) => accounts.map((a) => a.id)
  );
  const sideSnapshotsById = await getSideAccountSnapshotsBulk(
    allSideAccountIds
  );

  return snapshotRows.map(({ player, start, current }): PlayerRosterEntry => {
    const changes = changesByPlayer.get(player.id) ?? [];
    const teamChangesFor = (sideAccountId: string | null) =>
      changes.map(({ team_id, scores }) => ({
        teamId: team_id,
        scores: toSnapshotLike(
          scores.find((s) => s.side_account_id === sideAccountId) ?? null
        ),
      }));
    const mainAccount: AccountSnapshots = {
      start: toSnapshotLike(start),
      current: toSnapshotLike(current),
      teamChanges: teamChangesFor(null),
    };
    const sideAccounts: AccountSnapshots[] = (
      sideAccountsByPlayer[player.id] ?? []
    ).map((sideAccount) => {
      const pair = sideSnapshotsById.get(sideAccount.id);
      return {
        start: toSnapshotLike(pair?.start ?? null),
        current: toSnapshotLike(pair?.current ?? null),
        teamChanges: teamChangesFor(sideAccount.id),
      };
    });
    return { player, start, current, accounts: [mainAccount, ...sideAccounts] };
  });
}

export async function loadEnginePlayers(
  bingoId: string
): Promise<EnginePlayer[]> {
  const roster = await loadPlayerRoster(bingoId);
  return roster.map(({ player, accounts }) => ({
    playerId: player.id,
    teamId: player.team_id,
    accounts,
  }));
}

/**
 * Roster data for routes that display a per-player breakdown (`/team-data`,
 * `/my-team-data`) — same batched load as `loadEnginePlayers`, not collapsed
 * down to its bare `playerId`/`teamId`/`accounts` shape. Feeds `#54`'s fix:
 * those routes used to derive skill/activity deltas from `start`/`current`
 * directly (main account only), so a team with a side account showed a
 * roster sum lower than the engine's own team total for the same tile. Pair
 * this with `playerMetricDelta` (summed across `accounts`, side accounts
 * included) instead of recomputing the delta by hand.
 */
export async function loadPlayerRosterWithAccounts(
  bingoId: string
): Promise<PlayerRosterEntry[]> {
  return loadPlayerRoster(bingoId);
}

/**
 * The orchestrator every route calls: loads players/snapshots/approved-Drops
 * submissions for `bingoId` and runs the pure engine over `tiles` for
 * `teamIds`. `tiles` and `teamIds` are passed in (rather than re-resolved
 * here) so callers that already fetched the active board/team list — every
 * current call site — don't pay for it twice.
 */
export async function computeBingoCompletion(
  bingoId: string,
  tiles: EngineTile[],
  teamIds: string[]
): Promise<CompletionResult> {
  const dropsTileIds = tiles.filter((t) => t.type === "Drops").map((t) => t.id);

  const [players, approvedDropsTileIdsByTeam] = await Promise.all([
    loadEnginePlayers(bingoId),
    getApprovedDropsTileIdsByTeam(bingoId, dropsTileIds),
  ]);

  return computeCompletion(tiles, players, teamIds, approvedDropsTileIdsByTeam);
}
