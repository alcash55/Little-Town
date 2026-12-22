import type { BingoConfig } from '../BingoDetails/useBingoDetails';
import { useEndBingo, useRefreshStats, useStartNow } from './useBingoActions';
import type { HealthAndConflicts } from './useHealthAndConflicts';
import { useHealthAndConflicts } from './useHealthAndConflicts';
import type { OverviewFingerprintKey } from './bingoOverviewTypes';
import { useFingerprints } from '../useFingerprints';
import { useOverviewLoading } from './useOverviewLoading';
import { useResolvedBingo } from './useResolvedBingo';
import type { ResolvedBingo } from './useResolvedBingo';
import { useRosterData } from './useRosterData';
import type { RosterData } from './useRosterData';

type OverviewData = Omit<
  RosterData,
  'fetchPlayersAndBoard' | 'fetchPlayerStats' | 'fetchTeamStats' | 'fetchPendingScreenshots'
> &
  Pick<HealthAndConflicts, 'health' | 'healthError' | 'conflicts' | 'conflictsError'>;

type OverviewBingo = Pick<
  ResolvedBingo,
  'bingo' | 'teams' | 'error' | 'permissionDenied' | 'latestPendingCount' | 'historyDeletionAt'
>;

export type BingoOverviewState = OverviewData &
  OverviewBingo &
  ReturnType<typeof useRefreshStats> &
  ReturnType<typeof useStartNow> &
  ReturnType<typeof useEndBingo> & {
    loading: boolean;
    isActive: boolean;
    isComplete: boolean;
    isPlanned: boolean;
  };

function isPlannedStatus(bingo: BingoConfig | null): boolean {
  if (!bingo) return false;
  return bingo.status !== 'active' && bingo.status !== 'complete' && bingo.status !== 'archived';
}

export function useBingoOverview(): BingoOverviewState {
  const { record, serialize } = useFingerprints<OverviewFingerprintKey>();
  const resolved = useResolvedBingo(record);
  const roster = useRosterData(record);
  const healthAndConflicts = useHealthAndConflicts(record);
  const loading = useOverviewLoading({ resolved, roster, healthAndConflicts, serialize });

  const { bingo } = resolved;
  const start = useStartNow(bingo?.id, resolved.fetchBingo);
  const end = useEndBingo({
    bingoId: bingo?.id,
    bingoName: bingo?.name,
    reload: resolved.fetchBingo,
  });
  const stats = useRefreshStats();

  return {
    bingo,
    teams: resolved.teams,
    error: resolved.error,
    permissionDenied: resolved.permissionDenied,
    latestPendingCount: resolved.latestPendingCount,
    historyDeletionAt: resolved.historyDeletionAt,
    players: roster.players,
    board: roster.board,
    playerStats: roster.playerStats,
    playerStatsError: roster.playerStatsError,
    teamStats: roster.teamStats,
    unresolvableTiles: roster.unresolvableTiles,
    pendingScreenshots: roster.pendingScreenshots,
    health: healthAndConflicts.health,
    healthError: healthAndConflicts.healthError,
    conflicts: healthAndConflicts.conflicts,
    conflictsError: healthAndConflicts.conflictsError,
    loading,
    isActive: bingo?.status === 'active',
    isComplete: bingo?.status === 'complete',
    isPlanned: isPlannedStatus(bingo),
    ...start,
    ...end,
    ...stats,
  };
}
