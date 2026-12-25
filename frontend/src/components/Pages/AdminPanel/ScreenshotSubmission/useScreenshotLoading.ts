import { useCallback, useEffect, useRef, useState } from 'react';

type Fetcher = () => Promise<void>;

interface LoadingOptions {
  fetchPending: Fetcher;
  fetchUnattributed: Fetcher;
  fetchTeamsAndBoard: Fetcher;
  fetchPlayers: Fetcher;
}

export interface ScreenshotLoading {
  loading: boolean;
  refreshing: boolean;
  /** Read by the poller, so a tick skips while a manual refresh runs. */
  isRefreshing: () => boolean;
  refresh: () => Promise<void>;
}

/** The initial load, plus the manual refresh. */
export function useScreenshotLoading({
  fetchPending,
  fetchUnattributed,
  fetchTeamsAndBoard,
  fetchPlayers,
}: LoadingOptions): ScreenshotLoading {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  /** Guards `refresh` against overlapping calls without depending on render state. */
  const refreshingRef = useRef(false);
  /** Set when a refresh is asked for mid-refresh: the running one may have read the queue too early. */
  const refreshAgainRef = useRef(false);

  useEffect(() => {
    void Promise.all([
      fetchPending(),
      fetchUnattributed(),
      fetchTeamsAndBoard(),
      fetchPlayers(),
    ]).then(() => setLoading(false));
  }, [fetchPending, fetchUnattributed, fetchTeamsAndBoard, fetchPlayers]);

  const refresh = useCallback(async () => {
    if (refreshingRef.current) {
      refreshAgainRef.current = true;
      return;
    }
    refreshingRef.current = true;
    setRefreshing(true);
    try {
      do {
        refreshAgainRef.current = false;
        await Promise.all([fetchPending(), fetchUnattributed(), fetchTeamsAndBoard()]);
      } while (refreshAgainRef.current);
    } finally {
      refreshingRef.current = false;
      setRefreshing(false);
    }
  }, [fetchPending, fetchUnattributed, fetchTeamsAndBoard]);

  const isRefreshing = useCallback(() => refreshingRef.current, []);

  return { loading, refreshing, isRefreshing, refresh };
}
