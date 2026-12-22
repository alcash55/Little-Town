import { useCallback, useEffect, useState } from 'react';
import { requestActivation, requestEnd, requestStatsRefresh } from './bingoActionsApi';

const REFRESH_MESSAGE_MS = 8_000;

interface RefreshStats {
  refreshingStats: boolean;
  refreshStatsMessage: string | null;
  clearRefreshStatsMessage: () => void;
  refreshAllStats: () => Promise<void>;
}

export function useRefreshStats(): RefreshStats {
  const [refreshingStats, setRefreshingStats] = useState(false);
  const [refreshStatsMessage, setRefreshStatsMessage] = useState<string | null>(null);

  const clearRefreshStatsMessage = useCallback(() => setRefreshStatsMessage(null), []);

  useEffect(() => {
    if (!refreshStatsMessage) return;
    const timer = setTimeout(() => setRefreshStatsMessage(null), REFRESH_MESSAGE_MS);
    return () => clearTimeout(timer);
  }, [refreshStatsMessage]);

  const refreshAllStats = useCallback(async () => {
    setRefreshingStats(true);
    setRefreshStatsMessage(null);
    setRefreshStatsMessage(await requestStatsRefresh());
    setRefreshingStats(false);
  }, []);

  return { refreshingStats, refreshStatsMessage, clearRefreshStatsMessage, refreshAllStats };
}

interface StartNow {
  startingNow: boolean;
  startError: string | null;
  startNow: () => Promise<void>;
}

export function useStartNow(bingoId: string | undefined, reload: () => Promise<unknown>): StartNow {
  const [startingNow, setStartingNow] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const startNow = async (): Promise<void> => {
    if (!bingoId) return;
    setStartingNow(true);
    setStartError(null);
    const message = await requestActivation();
    if (message === null) await reload();
    else setStartError(message);
    setStartingNow(false);
  };

  return { startingNow, startError, startNow };
}

interface EndBingo {
  endDialogOpen: boolean;
  setEndDialogOpen: (open: boolean) => void;
  endConfirmName: string;
  setEndConfirmName: (name: string) => void;
  endNameMatches: boolean;
  ending: boolean;
  endError: string | null;
  endBingo: () => Promise<void>;
}

interface EndBingoOptions {
  bingoId: string | undefined;
  bingoName: string | undefined;
  reload: () => Promise<unknown>;
}

export function useEndBingo({ bingoId, bingoName, reload }: EndBingoOptions): EndBingo {
  const [endDialogOpen, setEndDialogOpen] = useState(false);
  const [endConfirmName, setEndConfirmName] = useState('');
  const [ending, setEnding] = useState(false);
  const [endError, setEndError] = useState<string | null>(null);

  const endNameMatches =
    endConfirmName.trim().toLowerCase() === (bingoName ?? '').trim().toLowerCase();

  const endBingo = async (): Promise<void> => {
    if (!bingoId || !endNameMatches) return;
    setEnding(true);
    setEndError(null);
    const message = await requestEnd(bingoId);
    if (message === null) {
      setEndDialogOpen(false);
      setEndConfirmName('');
      await reload();
    } else {
      setEndError(message);
    }
    setEnding(false);
  };

  return {
    endDialogOpen,
    setEndDialogOpen,
    endConfirmName,
    setEndConfirmName,
    endNameMatches,
    ending,
    endError,
    endBingo,
  };
}
