import { useCallback, useState } from 'react';
import { adminUrl, requestFailure } from './drafterApi';
import type { BingoPlayer } from './drafterTypes';

export interface RosterActionsState {
  removingRsn: string | null;
  removePlayer: (rsn: string) => Promise<void>;
  captainUpdatingRsn: string | null;
  setPlayerCaptain: (rsn: string, captainTeamId: string | null) => Promise<void>;
  /** Search/filter query for the tracked players autocomplete */
  playerSearchQuery: BingoPlayer | null;
  setPlayerSearchQuery: (player: BingoPlayer | null) => void;
}

/** Remove a player or change their captain flag, then refresh the roster. */
export function useRosterActions(reloadPlayers: () => Promise<void>): RosterActionsState {
  const [removingRsn, setRemovingRsn] = useState<string | null>(null);
  const [captainUpdatingRsn, setCaptainUpdatingRsn] = useState<string | null>(null);
  const [playerSearchQuery, setPlayerSearchQuery] = useState<BingoPlayer | null>(null);

  const setPlayerCaptain = useCallback(
    async (rsn: string, captainTeamId: string | null): Promise<void> => {
      setCaptainUpdatingRsn(rsn);
      const failure = await requestFailure(
        adminUrl(`/bingo/players/${encodeURIComponent(rsn)}/captain`),
        { method: 'PATCH', body: JSON.stringify({ captainTeamId }) },
      );
      if (failure) console.error('setPlayerCaptain failed', { error: failure });
      else await reloadPlayers();
      setCaptainUpdatingRsn(null);
    },
    [reloadPlayers],
  );

  const removePlayer = useCallback(
    async (rsn: string): Promise<void> => {
      setRemovingRsn(rsn);
      const failure = await requestFailure(adminUrl(`/bingo/players/${encodeURIComponent(rsn)}`), {
        method: 'DELETE',
      });
      if (failure) console.error('removePlayer failed', { error: failure });
      else await reloadPlayers();
      setRemovingRsn(null);
    },
    [reloadPlayers],
  );

  return {
    removingRsn,
    removePlayer,
    captainUpdatingRsn,
    setPlayerCaptain,
    playerSearchQuery,
    setPlayerSearchQuery,
  };
}
