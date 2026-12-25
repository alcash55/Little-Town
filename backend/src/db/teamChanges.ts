import { getDb } from "./client.js";
import type { HiscoreData } from "../types/index.js";

export interface TeamChangeScores {
  /** Null for the main account. */
  side_account_id: string | null;
  skills: HiscoreData["skills"] | null;
  activities: HiscoreData["activities"] | null;
}

export interface TeamChange {
  player_id: string;
  /** The team the player left, or null when that team was deleted since. */
  team_id: string | null;
  scores: TeamChangeScores[];
}

/**
 * Every time a player left a team since the bingo started, oldest first per
 * player. A database trigger writes these rows.
 */
export async function getTeamChanges(
  bingoId: string
): Promise<Map<string, TeamChange[]>> {
  const { data, error } = await getDb()
    .from("bingo_player_team_changes")
    .select("player_id, team_id, scores")
    .eq("bingo_id", bingoId)
    .order("id", { ascending: true });
  if (error) throw new Error(`Failed to get team changes: ${error.message}`);

  const byPlayer = new Map<string, TeamChange[]>();
  for (const change of (data ?? []) as TeamChange[]) {
    const changes = byPlayer.get(change.player_id);
    if (changes) changes.push(change);
    else byPlayer.set(change.player_id, [change]);
  }
  return byPlayer;
}

/** Player id -> teams they left since the bingo started. */
export async function getFormerTeamIds(
  bingoId: string
): Promise<Map<string, string[]>> {
  const { data, error } = await getDb()
    .from("bingo_player_team_changes")
    .select("player_id, team_id")
    .eq("bingo_id", bingoId)
    .not("team_id", "is", null);
  if (error) throw new Error(`Failed to get former teams: ${error.message}`);

  const teams = new Map<string, Set<string>>();
  for (const row of (data ?? []) as Array<{
    player_id: string;
    team_id: string;
  }>) {
    teams.set(
      row.player_id,
      (teams.get(row.player_id) ?? new Set()).add(row.team_id)
    );
  }
  return new Map([...teams].map(([playerId, ids]) => [playerId, [...ids]]));
}
