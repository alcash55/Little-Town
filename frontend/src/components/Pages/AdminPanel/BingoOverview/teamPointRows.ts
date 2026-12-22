import type { PlayerStat, TeamStat } from './bingoOverviewTypes';
import { valueOrFallback } from './valueOrFallback';

export interface TeamPointRow {
  team: string;
  points: number;
}

function byPointsDescending(a: TeamPointRow, b: TeamPointRow): number {
  return b.points - a.points;
}

/**
 * Prefers teamStats, the attribution-independent ground truth, so the chart
 * matches the "Total Points Scored" tile. Summing playerStats alone would
 * under-report whenever an approved submission has no player attribution.
 */
export function teamPointRows(playerStats: PlayerStat[], teamStats: TeamStat[]): TeamPointRow[] {
  if (teamStats.length > 0) {
    return teamStats
      .map((t) => ({ team: t.teamName, points: t.totalPoints }))
      .sort(byPointsDescending);
  }
  const byTeam = new Map<string, number>();
  for (const p of playerStats) {
    const key = valueOrFallback(p.teamName, 'Unassigned');
    byTeam.set(key, (byTeam.get(key) ?? 0) + p.totalPoints);
  }
  return Array.from(byTeam.entries())
    .map(([team, points]) => ({ team, points }))
    .sort(byPointsDescending);
}
