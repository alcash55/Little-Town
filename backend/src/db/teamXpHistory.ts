import { getDb } from "./client.js";
import { getTeamChanges, type TeamChange } from "./teamChanges.js";
import { BingoTeam } from "../types/index.js";

// -------------------------------------------------------
// Types (contract: GET /api/bingo/team-xp-history, TEAM-BRIEF.md Track A item 3)
// -------------------------------------------------------

export interface TeamXpSeriesPoint {
  date: string; // ISO-8601, UTC midnight of the bucket day
  totalXpGained: number;
}

export interface TeamXpHistory {
  teamId: string;
  teamName: string;
  series: TeamXpSeriesPoint[];
}

interface HistoryRow {
  player_id: string;
  total_xp: number;
  taken_at: string;
  type: "start" | "current";
}

/** A player's total XP when they left a team. */
export interface TeamXpChange {
  teamId: string | null;
  /** Undefined when no score was saved at that point. */
  totalXp?: number;
}

/** The part of a player's total XP that was gained while on one team. */
interface TeamStint {
  playerId: string;
  from: number;
  to: number;
}

/**
 * ===========================================================================
 * Bucketing rules (documented per the brief's ask)
 * ===========================================================================
 * Data source: bingo_player_hiscore_history (20260711000000_hiscore_
 * conflict_history.sql), main accounts only (side_account_id IS NULL) — same
 * "headline series" restriction the brief calls for; side accounts never
 * contribute to a team's chart.
 *
 * 1. Each player's baseline is their own 'start' history row's total_xp
 *    (there is exactly one, written once at registration/activation — see
 *    savePlayerSnapshot). A player with no 'start' row yet (registered but
 *    never snapshotted) is excluded entirely — there is nothing to measure
 *    "gained since start" against.
 * 2. Points are bucketed into UTC calendar-day buckets (`taken_at`'s date
 *    part). Multiple observations on the same day collapse to that day's
 *    max total_xp (XP is monotonic non-decreasing during a bingo — same
 *    assumption src/db/conflicts.ts makes — so max and "latest" agree modulo
 *    clock/ordering noise; max is the more defensive choice of the two).
 * 3. The chart's x-axis is the UNION of every date that has at least one
 *    observation from any included player in the bingo — NOT a filled-in
 *    contiguous calendar range. A bingo with sparse cron ticks gets a sparse
 *    but honest chart rather than a smoothed one.
 * 4. A team's value on a given date is the SUM, over that team's included
 *    players, of each player's (xp as of that date) - (their own baseline).
 *    "As of that date" carries a player's last known value forward across
 *    dates where they have no new observation (e.g. one player's account
 *    stopped reporting) rather than treating them as flat-zero on days when
 *    other players still have data — otherwise a single missed cron tick for
 *    one player would visibly dip the whole team's cumulative line.
 * 5. When a player changed team during the bingo, each team keeps what the
 *    player gained while on it (see db/teamChanges.ts). The old team's part is
 *    fixed from then on, and the new team starts from the XP at the move.
 * 6. XP gained without a team counts for the next team the player joins.
 *    Teams nobody with a baseline has been on get an empty `series` (not
 *    omitted: every configured team is always present).
 * ===========================================================================
 */
export async function getTeamXpHistory(
  bingoId: string,
  teams: BingoTeam[]
): Promise<TeamXpHistory[]> {
  const db = getDb();

  const [{ data: players, error: playersError }, changesByPlayer] =
    await Promise.all([
      db.from("bingo_players").select("id, team_id").eq("bingo_id", bingoId),
      getTeamChanges(bingoId),
    ]);

  if (playersError)
    throw new Error(`Failed to get players: ${playersError.message}`);
  const playerRows = (
    (players ?? []) as Array<{ id: string; team_id: string | null }>
  ).filter((p) => p.team_id || changesByPlayer.has(p.id));

  if (!playerRows.length) return buildTeamXpHistory(teams, [], [], new Map());

  const { data: history, error: historyError } = await db
    .from("bingo_player_hiscore_history")
    .select("player_id, total_xp, taken_at, type")
    .in(
      "player_id",
      playerRows.map((p) => p.id)
    )
    .is("side_account_id", null)
    .order("taken_at", { ascending: true });

  if (historyError)
    throw new Error(`Failed to get hiscore history: ${historyError.message}`);

  return buildTeamXpHistory(
    teams,
    playerRows,
    (history ?? []) as HistoryRow[],
    new Map(
      [...changesByPlayer].map(([playerId, changes]) => [
        playerId,
        changes.map(toXpChange),
      ])
    )
  );
}

function toXpChange({ team_id, scores }: TeamChange): TeamXpChange {
  return {
    teamId: team_id,
    totalXp: scores
      .find((s) => s.side_account_id === null)
      ?.skills?.find((skill) => skill.name === "Overall")?.xp,
  };
}

/** Rule 5: split each player's XP range into one part per team they were on. */
function groupStintsByTeam(
  players: Array<{ id: string; team_id: string | null }>,
  baselineByPlayer: Map<string, number>,
  changesByPlayer: Map<string, TeamXpChange[]>
): Map<string, TeamStint[]> {
  const stintsByTeam = new Map<string, TeamStint[]>();
  for (const { id: playerId, team_id } of players) {
    let from = baselineByPlayer.get(playerId);
    if (from === undefined) continue;
    const ends: TeamXpChange[] = [
      ...(changesByPlayer.get(playerId) ?? []),
      { teamId: team_id, totalXp: Infinity },
    ];
    for (const { teamId, totalXp } of ends) {
      const to = Math.max(totalXp ?? from, from);
      if (teamId) {
        const stints = stintsByTeam.get(teamId) ?? [];
        stints.push({ playerId, from, to });
        stintsByTeam.set(teamId, stints);
      }
      from = to;
    }
  }
  return stintsByTeam;
}

/** The bucketing rules above, without the database. */
export function buildTeamXpHistory(
  teams: BingoTeam[],
  players: Array<{ id: string; team_id: string | null }>,
  history: HistoryRow[],
  changesByPlayer: Map<string, TeamXpChange[]>
): TeamXpHistory[] {
  // Hiscores report an unranked Overall as -1, which would chart as one extra XP gained.
  const rows = history.map((row) => ({
    ...row,
    total_xp: Math.max(0, row.total_xp),
  }));

  // Rule 1: baseline = earliest 'start' row's total_xp per player.
  const baselineByPlayer = new Map<string, number>();
  for (const row of rows) {
    if (row.type !== "start") continue;
    if (!baselineByPlayer.has(row.player_id))
      baselineByPlayer.set(row.player_id, row.total_xp);
  }

  // Rule 2: per-player, per-day max total_xp; also collect the global date union.
  const dailyByPlayer = new Map<string, Map<string, number>>();
  const allDates = new Set<string>();
  for (const row of rows) {
    if (!baselineByPlayer.has(row.player_id)) continue;
    const date = row.taken_at.slice(0, 10);
    allDates.add(date);
    const perPlayer = dailyByPlayer.get(row.player_id) ?? new Map();
    dailyByPlayer.set(row.player_id, perPlayer);
    perPlayer.set(date, Math.max(row.total_xp, perPlayer.get(date) ?? 0));
  }
  const sortedDates = Array.from(allDates).sort();

  // Rule 4: each player's last known XP on every date, carried forward.
  const xpByDate = new Map<string, number[]>();
  for (const [playerId, daily] of dailyByPlayer) {
    let last = baselineByPlayer.get(playerId)!;
    xpByDate.set(
      playerId,
      sortedDates.map((date) => (last = daily.get(date) ?? last))
    );
  }

  const stintsByTeam = groupStintsByTeam(
    players,
    baselineByPlayer,
    changesByPlayer
  );

  return teams.map((team) => {
    const stints = stintsByTeam.get(team.id) ?? [];
    const series = stints.length
      ? sortedDates.map((date, i) => ({
          date: `${date}T00:00:00.000Z`,
          totalXpGained: stints.reduce((sum, { playerId, from, to }) => {
            const xp = xpByDate.get(playerId)![i];
            return sum + Math.min(Math.max(xp, from), to) - from;
          }, 0),
        }))
      : [];
    return { teamId: team.id, teamName: team.name, series };
  });
}
