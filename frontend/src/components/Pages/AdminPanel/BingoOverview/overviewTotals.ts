import type { Tile } from '../BoardBuilder/useBoardBuilder';
import type { PlayerStat, TeamStat } from './bingoOverviewTypes';

interface OverviewTotals {
  totalPoints: number;
  tilesCompleted: number;
  pointsPossible: number;
  staleCount: number;
  unattributedTiles: number;
}

interface TotalsInput {
  teamStats: TeamStat[];
  playerStats: PlayerStat[];
  board: Tile[];
}

function sumOf<T>(rows: T[], pick: (row: T) => number): number {
  return rows.reduce((sum, row) => sum + pick(row), 0);
}

/**
 * Headline KPIs prefer team-level stats, computed straight from team_id and
 * independent of the optional per-submission player attribution. They fall
 * back to summing player stats when team stats have not loaded. Player totals
 * alone under-report whenever an admin approved a screenshot without picking
 * a player.
 */
export function overviewTotals({ teamStats, playerStats, board }: TotalsInput): OverviewTotals {
  const hasTeamStats = teamStats.length > 0;
  return {
    totalPoints: hasTeamStats
      ? sumOf(teamStats, (t) => t.totalPoints)
      : sumOf(playerStats, (p) => p.totalPoints),
    tilesCompleted: hasTeamStats
      ? sumOf(teamStats, (t) => t.tilesCompleted)
      : sumOf(playerStats, (p) => p.tilesCompleted),
    pointsPossible: sumOf(board, (t) => t.points),
    staleCount: playerStats.filter((p) => p.rsnStale).length,
    unattributedTiles: sumOf(teamStats, (t) => t.unattributedTiles),
  };
}
