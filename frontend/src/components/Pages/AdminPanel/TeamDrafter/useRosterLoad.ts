import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchBingoTeams, type BingoOutcome } from './useBingoTeams';
import { fetchPlayers, type LoadedPlayers } from './useDraftBoard';
import type { BingoPlayer, BingoTeam } from './drafterTypes';

const ROSTER_LOAD_ERROR = 'Could not refresh the roster. The list below may be out of date.';

/** What the server returned for one load. */
export interface RosterSnapshot {
  teams: BingoTeam[];
  players: BingoPlayer[];
}

/** Resolves to what this load read, or null when either request failed. */
export type ReloadRoster = () => Promise<RosterSnapshot | null>;

export interface RosterLoadState {
  /** True until the first load finishes. */
  loadingBingo: boolean;
  loadingPlayers: boolean;
  /** Set when the last load failed, so the board on screen may be out of date. */
  playersError: string | null;
  /** Refetches teams and players; also the retry for a failed load. */
  reloadPlayers: ReloadRoster;
}

interface RosterLoadOptions {
  applyTeams: (outcome: BingoOutcome) => void;
  applyPlayers: (loaded: LoadedPlayers, teams: BingoTeam[]) => void;
}

/**
 * Loads teams and players as one unit, on mount and on every reload. They are
 * applied together or not at all, so the board never pairs new teams with old
 * players, and only the newest request is applied: an older one that lands
 * late describes a roster from before the change that triggered the newer one.
 */
export function useRosterLoad({ applyTeams, applyPlayers }: RosterLoadOptions): RosterLoadState {
  const [loadingBingo, setLoadingBingo] = useState(true);
  const [loadingPlayers, setLoadingPlayers] = useState(true);
  const [playersError, setPlayersError] = useState<string | null>(null);
  const newestRequest = useRef(0);
  const hasTeams = useRef(false);

  const apply = useCallback(
    (bingo: BingoOutcome, roster: Awaited<ReturnType<typeof fetchPlayers>>): void => {
      // Without teams there is no board to protect, so a failed first load
      // reports itself through applyTeams and still lists the players.
      const teamsFailed = bingo.kind !== 'loaded' && hasTeams.current;
      if (bingo.kind !== 'loaded' && !hasTeams.current) applyTeams(bingo);
      if (roster.kind === 'failed' || teamsFailed) {
        console.error('Failed to load the roster', { bingo, roster });
        setPlayersError(ROSTER_LOAD_ERROR);
        return;
      }
      setPlayersError(null);
      if (bingo.kind === 'loaded') {
        hasTeams.current = true;
        applyTeams(bingo);
      }
      applyPlayers(roster, bingo.kind === 'loaded' ? bingo.teams : []);
    },
    [applyTeams, applyPlayers],
  );

  const load = useCallback<ReloadRoster>(async () => {
    newestRequest.current += 1;
    const request = newestRequest.current;
    const [bingo, roster] = await Promise.all([fetchBingoTeams(), fetchPlayers()]);
    if (request === newestRequest.current) {
      apply(bingo, roster);
      setLoadingBingo(false);
      setLoadingPlayers(false);
    }
    return bingo.kind === 'loaded' && roster.kind === 'loaded'
      ? { teams: bingo.teams, players: roster.players }
      : null;
  }, [apply]);

  useEffect(() => {
    void load();
  }, [load]);

  const reloadPlayers = useCallback<ReloadRoster>(() => {
    setLoadingPlayers(true);
    return load();
  }, [load]);

  return { loadingBingo, loadingPlayers, playersError, reloadPlayers };
}
