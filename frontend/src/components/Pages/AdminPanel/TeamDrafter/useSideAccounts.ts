import { useCallback, useState } from 'react';
import { postSideAccount } from './sideAccountsApi';
import { useRemoveSideAccount } from './useRemoveSideAccount';
import { useSideAccountDialog, type SideAccountDialogState } from './useSideAccountDialog';
import { withSideAccount, type SideAccountsByPlayer } from './sideAccountMap';

export type SideAccountsState = Omit<
  SideAccountDialogState,
  'setSideAccounts' | 'setSideAccountError'
> & {
  addingSideAccount: boolean;
  addSideAccount: () => Promise<void>;
  removeSideAccount: (sideAccountId: string) => Promise<void>;
};

interface SideAccountsOptions {
  /** Keeps the roster-wide side-account map in step with the dialog. */
  updateByPlayer: (update: (previous: SideAccountsByPlayer) => SideAccountsByPlayer) => void;
}

/** Add and remove side accounts for the player whose dialog is open. */
export function useSideAccounts(options: SideAccountsOptions): SideAccountsState {
  const { updateByPlayer } = options;
  const { setSideAccounts, setSideAccountError, ...dialog } = useSideAccountDialog();
  const { sideAccountPlayer, newSideRsn, newSideNotes, setNewSideRsn, setNewSideNotes } = dialog;
  const [addingSideAccount, setAddingSideAccount] = useState(false);

  const addSideAccount = useCallback(async (): Promise<void> => {
    if (!sideAccountPlayer || !newSideRsn.trim()) return;
    setAddingSideAccount(true);
    setSideAccountError(null);
    const notes = newSideNotes.trim();
    const outcome = await postSideAccount({
      playerRsn: sideAccountPlayer.rsn,
      rsn: newSideRsn.trim(),
      notes: notes === '' ? undefined : notes,
    });
    if (outcome.kind === 'ok') {
      const { account } = outcome;
      setSideAccounts((prev) => [...prev, account]);
      updateByPlayer((map) => withSideAccount({ map, playerId: sideAccountPlayer.id, account }));
      setNewSideRsn('');
      setNewSideNotes('');
    } else {
      setSideAccountError(outcome.message);
    }
    setAddingSideAccount(false);
  }, [
    sideAccountPlayer,
    newSideRsn,
    newSideNotes,
    updateByPlayer,
    setSideAccounts,
    setSideAccountError,
    setNewSideRsn,
    setNewSideNotes,
  ]);

  const removeSideAccount = useRemoveSideAccount({
    player: sideAccountPlayer,
    setSideAccounts,
    setError: setSideAccountError,
    updateByPlayer,
  });

  return { ...dialog, addingSideAccount, addSideAccount, removeSideAccount };
}
