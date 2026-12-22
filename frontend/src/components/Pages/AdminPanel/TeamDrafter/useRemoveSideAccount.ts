import { useCallback } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { deleteSideAccount } from './sideAccountsApi';
import { withoutSideAccount, type SideAccountsByPlayer } from './sideAccountMap';
import type { BingoPlayer, SideAccount } from './drafterTypes';

interface RemoveSideAccountOptions {
  player: BingoPlayer | null;
  setSideAccounts: Dispatch<SetStateAction<SideAccount[]>>;
  setError: (message: string | null) => void;
  updateByPlayer: (update: (previous: SideAccountsByPlayer) => SideAccountsByPlayer) => void;
}

/** Remove one side account by id from the player whose dialog is open. */
export function useRemoveSideAccount(
  options: RemoveSideAccountOptions,
): (sideAccountId: string) => Promise<void> {
  const { player, setSideAccounts, setError, updateByPlayer } = options;
  return useCallback(
    async (sideAccountId: string): Promise<void> => {
      if (!player) return;
      const failure = await deleteSideAccount({ playerRsn: player.rsn, sideAccountId });
      if (failure !== null) {
        setError(failure);
        return;
      }
      setSideAccounts((prev) => prev.filter((s) => s.id !== sideAccountId));
      updateByPlayer((map) => withoutSideAccount({ map, playerId: player.id, sideAccountId }));
    },
    [player, setSideAccounts, setError, updateByPlayer],
  );
}
