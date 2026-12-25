import { useCallback, useState } from 'react';
import { adminUrl, requestFailure } from './drafterApi';
import type { BingoPlayer } from './drafterTypes';

export interface RosterActionsState {
  /** The last failed removal or captain change; cleared by the next one. */
  rosterError: string | null;
  removingRsn: string | null;
  removePlayer: (rsn: string) => Promise<void>;
  captainUpdatingRsn: string | null;
  setPlayerCaptain: (rsn: string, captainTeamId: string | null) => Promise<void>;
  /** Search/filter query for the tracked players autocomplete */
  playerSearchQuery: BingoPlayer | null;
  setPlayerSearchQuery: (player: BingoPlayer | null) => void;
}

/** Remove a player or change their captain flag, then refresh the roster. */
export function useRosterActions(reloadPlayers: () => Promise<unknown>): RosterActionsState {
  const [rosterError, setRosterError] = useState<string | null>(null);
  const [removingRsn, setRemovingRsn] = useState<string | null>(null);
  const [captainUpdatingRsn, setCaptainUpdatingRsn] = useState<string | null>(null);
  const [playerSearchQuery, setPlayerSearchQuery] = useState<BingoPlayer | null>(null);

  const setPlayerCaptain = useCallback(
    async (rsn: string, captainTeamId: string | null): Promise<void> => {
      setRosterError(null);
      setCaptainUpdatingRsn(rsn);
      const failure = await requestFailure(
        adminUrl(`/bingo/players/${encodeURIComponent(rsn)}/captain`),
        { method: 'PATCH', body: JSON.stringify({ captainTeamId }) },
      );
      if (failure) {
        console.error('setPlayerCaptain failed', { error: failure });
        setRosterError(`Could not change the captain setting for ${rsn}. Please try again.`);
      } else await reloadPlayers();
      setCaptainUpdatingRsn(null);
    },
    [reloadPlayers],
  );

  const removePlayer = useCallback(
    async (rsn: string): Promise<void> => {
      setRosterError(null);
      setRemovingRsn(rsn);
      const failure = await requestFailure(adminUrl(`/bingo/players/${encodeURIComponent(rsn)}`), {
        method: 'DELETE',
      });
      if (failure) {
        console.error('removePlayer failed', { error: failure });
        setRosterError(`Could not remove ${rsn}. Please try again.`);
      } else await reloadPlayers();
      setRemovingRsn(null);
    },
    [reloadPlayers],
  );

  return {
    rosterError,
    removingRsn,
    removePlayer,
    captainUpdatingRsn,
    setPlayerCaptain,
    playerSearchQuery,
    setPlayerSearchQuery,
  };
}
