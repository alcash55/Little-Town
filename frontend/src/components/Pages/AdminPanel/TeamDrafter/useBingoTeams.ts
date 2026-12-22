import { useCallback, useEffect, useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { describeApiError } from '../../../../utils/apiError';
import { adminUrl, errorText } from './drafterApi';
import type { BingoTeam } from './drafterTypes';

type BingoOutcome =
  { kind: 'loaded'; teams: BingoTeam[] } | { kind: 'denied' } | { kind: 'failed'; message: string };

interface BingoDetailsBody {
  data?: { teamObjects?: BingoTeam[] } | null;
}

async function fetchBingoTeams(): Promise<BingoOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/details'));
    if (!res.ok) {
      const info = await describeApiError(res, 'Failed to load bingo details');
      return info.isPermissionError
        ? { kind: 'denied' }
        : { kind: 'failed', message: info.message };
    }
    const json: BingoDetailsBody = await res.json();
    const teams = [...(json.data?.teamObjects ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
    return { kind: 'loaded', teams };
  } catch (error) {
    return { kind: 'failed', message: errorText(error) };
  }
}

export interface BingoTeamsState {
  teams: BingoTeam[];
  loadingBingo: boolean;
  bingoError: string | null;
  // True when the gating GET (bingo details) 401/403'd. The page shows
  // PageLayout's permission-denied state instead of an empty drafter (same
  // pattern as BingoDetails/BoardBuilder/BingoOverview).
  permissionDenied: boolean;
}

/**
 * Loads the active bingo's team list once on mount, then hands the teams to
 * `onLoaded` (an empty list when the load failed or was denied, so the player
 * load still runs).
 */
export function useBingoTeams(onLoaded: (teams: BingoTeam[]) => Promise<void>): BingoTeamsState {
  const [teams, setTeams] = useState<BingoTeam[]>([]);
  const [loadingBingo, setLoadingBingo] = useState(true);
  const [bingoError, setBingoError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const apply = useCallback(
    (outcome: BingoOutcome) => {
      if (outcome.kind === 'loaded') {
        setPermissionDenied(false);
        setTeams(outcome.teams);
      }
      if (outcome.kind === 'denied') setPermissionDenied(true);
      if (outcome.kind === 'failed') setBingoError(outcome.message);
      setLoadingBingo(false);
      void onLoaded(outcome.kind === 'loaded' ? outcome.teams : []);
    },
    [onLoaded],
  );

  useEffect(() => {
    void fetchBingoTeams().then(apply);
  }, [apply]);

  return { teams, loadingBingo, bingoError, permissionDenied };
}
