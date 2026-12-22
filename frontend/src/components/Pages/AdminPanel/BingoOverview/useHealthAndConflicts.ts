import { useCallback, useState } from 'react';
import type { PlayerConflict, ServiceHealth } from './bingoOverviewTypes';
import { requestConflicts, requestHealth } from './overviewListApi';
import type { OverviewRecorder } from './bingoOverviewTypes';

export interface HealthAndConflicts {
  health: ServiceHealth[];
  healthError: string | null;
  conflicts: PlayerConflict[];
  conflictsError: string | null;
  fetchHealth: () => Promise<void>;
  /** Clears the list when there is no bingo yet. */
  fetchConflicts: (bingoId: string | null) => Promise<void>;
}

export function useHealthAndConflicts(record: OverviewRecorder): HealthAndConflicts {
  const [health, setHealth] = useState<ServiceHealth[]>([]);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [conflicts, setConflicts] = useState<PlayerConflict[]>([]);
  const [conflictsError, setConflictsError] = useState<string | null>(null);

  const fetchHealth = useCallback(async () => {
    const result = await requestHealth();
    setHealthError(result.error);
    if (!result.items) return;
    setHealth(result.items);
    record('health', JSON.stringify(result.items));
  }, [record]);

  const fetchConflicts = useCallback(
    async (bingoId: string | null) => {
      if (!bingoId) {
        setConflicts([]);
        setConflictsError(null);
        return;
      }
      const result = await requestConflicts(bingoId);
      setConflictsError(result.error);
      if (!result.items) return;
      setConflicts(result.items);
      record('conflicts', JSON.stringify(result.items));
    },
    [record],
  );

  return { health, healthError, conflicts, conflictsError, fetchHealth, fetchConflicts };
}
