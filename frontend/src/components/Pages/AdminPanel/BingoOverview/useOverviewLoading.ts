import { useCallback, useEffect, useState } from 'react';
import type { HealthAndConflicts } from './useHealthAndConflicts';
import { useOverviewPolling } from './useOverviewPolling';
import type { ResolvedBingo } from './useResolvedBingo';
import type { RosterData } from './useRosterData';

interface OverviewSources {
  resolved: ResolvedBingo;
  roster: RosterData;
  healthAndConflicts: HealthAndConflicts;
}

function useInitialLoad({ resolved, roster, healthAndConflicts }: OverviewSources): boolean {
  const [loading, setLoading] = useState(true);
  const { fetchBingo } = resolved;
  const { fetchPlayersAndBoard, fetchPlayerStats, fetchTeamStats, fetchPendingScreenshots } =
    roster;
  const { fetchHealth, fetchConflicts } = healthAndConflicts;

  useEffect(() => {
    const load = async (): Promise<void> => {
      const bingoData = await fetchBingo();
      await Promise.all([
        fetchPlayersAndBoard(),
        fetchPlayerStats(),
        fetchTeamStats(),
        fetchPendingScreenshots(),
        fetchHealth(),
        fetchConflicts(bingoData?.id ?? null),
      ]);
      setLoading(false);
    };
    void load();
  }, [
    fetchBingo,
    fetchPlayersAndBoard,
    fetchPlayerStats,
    fetchTeamStats,
    fetchPendingScreenshots,
    fetchHealth,
    fetchConflicts,
  ]);

  return loading;
}

// The poll also refreshes player stats, so a backfilled screenshot
// attribution shows up in an already-open tab as fast as every other card.
function useRefreshAll({
  resolved,
  roster,
  healthAndConflicts,
}: OverviewSources): () => Promise<void> {
  const { fetchBingo, bingoIdRef } = resolved;
  const { fetchPlayerStats, fetchTeamStats, fetchPendingScreenshots } = roster;
  const { fetchHealth, fetchConflicts } = healthAndConflicts;

  return useCallback(async () => {
    await fetchBingo();
    await Promise.all([
      fetchPendingScreenshots(),
      fetchHealth(),
      fetchConflicts(bingoIdRef.current),
      fetchTeamStats(),
      fetchPlayerStats(),
    ]);
  }, [
    fetchBingo,
    bingoIdRef,
    fetchPendingScreenshots,
    fetchHealth,
    fetchConflicts,
    fetchTeamStats,
    fetchPlayerStats,
  ]);
}

interface OverviewLoadingOptions extends OverviewSources {
  serialize: () => string;
}

/**
 * Runs the first load, then keeps everything fresh by polling. Returns true
 * while the first load is still running.
 */
export function useOverviewLoading(options: OverviewLoadingOptions): boolean {
  const loading = useInitialLoad(options);
  const refresh = useRefreshAll(options);
  useOverviewPolling({ refresh, serialize: options.serialize });
  return loading;
}
