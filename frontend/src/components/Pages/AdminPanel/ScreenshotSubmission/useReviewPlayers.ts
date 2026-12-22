import { useCallback, useState } from 'react';
import type { BingoPlayer } from '../TeamDrafter/useTeamDrafter';
import { requestPlayers } from './screenshotApi';

export interface ReviewPlayers {
  players: BingoPlayer[];
  fetchPlayers: () => Promise<void>;
}

/**
 * The player picker's option list. Fetched once on mount: it does not need
 * to track the poll or a manual refresh. A failure leaves the picker empty.
 */
export function useReviewPlayers(): ReviewPlayers {
  const [players, setPlayers] = useState<BingoPlayer[]>([]);

  const fetchPlayers = useCallback(async () => {
    const rows = await requestPlayers();
    if (rows) setPlayers(rows);
  }, []);

  return { players, fetchPlayers };
}
