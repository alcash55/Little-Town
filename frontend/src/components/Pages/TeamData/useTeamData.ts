import { useCallback, useEffect, useState } from 'react';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';
import { getApiOrigin } from '../../../utils/getApiOrigin';

const BASE_URL = `${getApiOrigin()}/api/bingo`;

export type TileInfo = {
  task: string;
  type: 'Kill Count' | 'Experience' | 'Drops';
  points: number;
  target: number | null;
};

export type PlayerRow = {
  rsn: string;
  playerId: string;
  teamId: string | null;
  teamName: string;
  isCaptain: boolean;
  /** Left this team during the bingo; the row shows what they earned on it. */
  formerMember?: boolean;
  snapshotTakenAt: string | null;
  skillDeltas: Record<string, number>;
  activityDeltas: Record<string, number>;
  /** For Drops tiles: task name → 'approved' | 'pending' */
  dropStatus: Record<string, 'approved' | 'pending'>;
};

export type MyTeamDataResponse = {
  bingoName: string;
  startDate: string;
  endDate: string;
  teamId: string | null;
  teamName: string;
  tiles: TileInfo[];
  players: PlayerRow[];
};

export interface UseTeamDataResult {
  data: MyTeamDataResponse | null;
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refresh: () => Promise<void>;
}

interface TeamDataEnvelope {
  data?: MyTeamDataResponse | null;
  error?: string;
}

type TeamDataResult =
  { kind: 'loaded'; data: MyTeamDataResponse | null } | { kind: 'failed'; message: string };

/** Never rejects: failures come back as `failed` so callers apply state in one place. */
async function loadTeamData(): Promise<TeamDataResult> {
  try {
    const res = await fetchWithAuth(`${BASE_URL}/my-team-data`);
    const json: TeamDataEnvelope = await res.json().catch(() => ({}));
    if (!res.ok) return { kind: 'failed', message: json.error ?? res.statusText };
    return { kind: 'loaded', data: json.data ?? null };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to load team data.';
    return { kind: 'failed', message };
  }
}

export function useTeamData(): UseTeamDataResult {
  const [data, setData] = useState<MyTeamDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const applyResult = useCallback((result: TeamDataResult) => {
    if (result.kind === 'loaded') {
      setData(result.data);
      setLastUpdated(new Date());
    } else {
      setError(result.message);
    }
    setLoading(false);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    applyResult(await loadTeamData());
  }, [applyResult]);

  // `loading` starts true, so the first load has no state to reset before it settles.
  useEffect(() => {
    let active = true;
    void loadTeamData().then((result) => {
      if (active) applyResult(result);
    });
    return () => {
      active = false;
    };
  }, [applyResult]);

  return { data, loading, error, lastUpdated, refresh };
}
