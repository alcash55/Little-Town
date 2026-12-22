import { useCallback, useState } from 'react';
import { fetchSideAccounts } from './sideAccountsApi';
import type { BingoPlayer, SideAccount } from './drafterTypes';
import type { Dispatch, SetStateAction } from 'react';

export interface SideAccountDialogState {
  /** Player whose side-account dialog is open (null = closed) */
  sideAccountPlayer: BingoPlayer | null;
  sideAccounts: SideAccount[];
  setSideAccounts: Dispatch<SetStateAction<SideAccount[]>>;
  loadingSideAccounts: boolean;
  newSideRsn: string;
  setNewSideRsn: (value: string) => void;
  newSideNotes: string;
  setNewSideNotes: (value: string) => void;
  sideAccountError: string | null;
  setSideAccountError: (message: string | null) => void;
  openSideAccountDialog: (player: BingoPlayer) => Promise<void>;
  closeSideAccountDialog: () => void;
}

/** Open/close and list state for the side-accounts dialog of one player. */
export function useSideAccountDialog(): SideAccountDialogState {
  const [sideAccountPlayer, setSideAccountPlayer] = useState<BingoPlayer | null>(null);
  const [sideAccounts, setSideAccounts] = useState<SideAccount[]>([]);
  const [loadingSideAccounts, setLoadingSideAccounts] = useState(false);
  const [newSideRsn, setNewSideRsn] = useState('');
  const [newSideNotes, setNewSideNotes] = useState('');
  const [sideAccountError, setSideAccountError] = useState<string | null>(null);

  const openSideAccountDialog = useCallback(async (player: BingoPlayer): Promise<void> => {
    setSideAccountPlayer(player);
    setSideAccounts([]);
    setSideAccountError(null);
    setNewSideRsn('');
    setNewSideNotes('');
    setLoadingSideAccounts(true);
    const outcome = await fetchSideAccounts(player.rsn);
    if (outcome.kind === 'ok') setSideAccounts(outcome.accounts);
    else setSideAccountError(outcome.message);
    setLoadingSideAccounts(false);
  }, []);

  const closeSideAccountDialog = useCallback(() => {
    setSideAccountPlayer(null);
    setSideAccounts([]);
    setSideAccountError(null);
    setNewSideRsn('');
    setNewSideNotes('');
  }, []);

  return {
    sideAccountPlayer,
    sideAccounts,
    setSideAccounts,
    loadingSideAccounts,
    newSideRsn,
    setNewSideRsn,
    newSideNotes,
    setNewSideNotes,
    sideAccountError,
    setSideAccountError,
    openSideAccountDialog,
    closeSideAccountDialog,
  };
}
