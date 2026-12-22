import { useCallback, useRef, useState } from 'react';
import type { MutableRefObject } from 'react';
import type { BingoConfig } from '../BingoDetails/useBingoDetails';
import type { BingoTeam } from '../TeamDrafter/useTeamDrafter';
import type { BingoWithTeams, LatestBingoResponse } from './bingoOverviewTypes';
import type { OverviewRecorder } from './bingoOverviewTypes';

export interface BingoSlots {
  bingo: BingoConfig | null;
  teams: BingoTeam[];
  permissionDenied: boolean;
  error: string | null;
  latestPendingCount: number;
  historyDeletionAt: string | null;
  /** Tracks the active bingo id across renders without re-subscribing the poll effect. */
  bingoIdRef: MutableRefObject<string | null>;
  applyBingo: (data: BingoWithTeams | null) => void;
  /** Clears the bingo and everything derived from /bingo/latest. */
  resetBingo: () => void;
  applyLatestData: (data: LatestBingoResponse | null, record: OverviewRecorder) => void;
  applyDetailsData: (data: BingoWithTeams) => void;
  setPermissionDenied: (denied: boolean) => void;
  setError: (message: string) => void;
}

function sortTeams(teamObjects: BingoTeam[]): BingoTeam[] {
  return [...teamObjects].sort((a, b) => a.sortOrder - b.sortOrder);
}

interface BingoRecord {
  bingo: BingoConfig | null;
  teams: BingoTeam[];
  bingoIdRef: MutableRefObject<string | null>;
  applyBingo: (data: BingoWithTeams | null) => void;
}

function useBingoRecord(): BingoRecord {
  const [bingo, setBingo] = useState<BingoConfig | null>(null);
  const [teams, setTeams] = useState<BingoTeam[]>([]);
  const bingoIdRef = useRef<string | null>(null);

  const applyBingo = useCallback((data: BingoWithTeams | null) => {
    setBingo(data);
    bingoIdRef.current = data?.id ?? null;
    if (data?.teamObjects) setTeams(sortTeams(data.teamObjects));
  }, []);

  return { bingo, teams, bingoIdRef, applyBingo };
}

/**
 * State for "the bingo", with setters grouped into the few moves the fetch
 * outcomes need.
 */
export function useBingoSlots(): BingoSlots {
  const { bingo, teams, bingoIdRef, applyBingo } = useBingoRecord();
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The count straight from /bingo/latest. It drives only the "ended with N
  // screenshots awaiting review" banner, apart from the full pending list.
  const [latestPendingCount, setLatestPendingCount] = useState(0);
  const [historyDeletionAt, setHistoryDeletionAt] = useState<string | null>(null);

  const resetBingo = useCallback(() => {
    applyBingo(null);
    setLatestPendingCount(0);
    setHistoryDeletionAt(null);
  }, [applyBingo]);

  const applyLatestData = useCallback(
    (data: LatestBingoResponse | null, record: OverviewRecorder) => {
      applyBingo(data?.bingo ?? null);
      setHistoryDeletionAt(data?.historyDeletionAt ?? null);
      record('bingo', JSON.stringify(data));
      setLatestPendingCount(
        typeof data?.pendingScreenshots === 'number' ? data.pendingScreenshots : 0,
      );
    },
    [applyBingo],
  );

  const applyDetailsData = useCallback(
    (data: BingoWithTeams) => {
      applyBingo(data);
      setLatestPendingCount(0);
      setHistoryDeletionAt(null);
    },
    [applyBingo],
  );

  return {
    bingo,
    teams,
    permissionDenied,
    error,
    latestPendingCount,
    historyDeletionAt,
    bingoIdRef,
    applyBingo,
    resetBingo,
    applyLatestData,
    applyDetailsData,
    setPermissionDenied,
    setError,
  };
}
