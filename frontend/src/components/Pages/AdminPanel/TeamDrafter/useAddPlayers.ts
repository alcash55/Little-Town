import { useCallback, useState } from 'react';
import { parseCsv, registerRsns, uniqueRsns } from './playerRegistration';
import type { AddResult } from './drafterTypes';

export interface AddPlayersState {
  csvInput: string;
  setCsvInput: (value: string) => void;
  addingPlayers: boolean;
  addPlayerError: string | null;
  addResults: Record<string, AddResult>;
  addPlayersFromCsv: () => Promise<void>;
}

/**
 * Add players from the CSV textarea. On hiscore failure it falls back to a
 * WOM name-change lookup before giving up; `reloadPlayers` refreshes the
 * roster afterwards.
 */
export function useAddPlayers(reloadPlayers: () => Promise<unknown>): AddPlayersState {
  const [csvInput, setCsvInput] = useState('');
  const [addingPlayers, setAddingPlayers] = useState(false);
  const [addPlayerError, setAddPlayerError] = useState<string | null>(null);
  const [addResults, setAddResults] = useState<Record<string, AddResult>>({});

  const addPlayersFromCsv = useCallback(async (): Promise<void> => {
    const rsns = uniqueRsns(parseCsv(csvInput));
    if (!rsns.length) return;

    setAddingPlayers(true);
    setAddPlayerError(null);
    setAddResults({});

    const results = await registerRsns(rsns);

    setAddResults(results);
    setCsvInput('');
    setAddingPlayers(false);

    const anyFailed = Object.values(results).some((r) => r.status === 'error');
    if (anyFailed) setAddPlayerError('Some players could not be added — see results below.');

    await reloadPlayers();
  }, [csvInput, reloadPlayers]);

  return { csvInput, setCsvInput, addingPlayers, addPlayerError, addResults, addPlayersFromCsv };
}
