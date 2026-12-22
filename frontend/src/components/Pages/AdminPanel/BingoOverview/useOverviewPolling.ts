import { useCallback, useEffect, useRef } from 'react';
import { createPoller } from './overviewPoller';

// An admin tab left open and idle used to poll every endpoint every 45s
// whether or not anything had changed. BASE_POLL_INTERVAL_MS is the floor
// (first tick, and any tick after a real change). Each consecutive no-change
// tick backs off by POLL_BACKOFF_FACTOR up to MAX_POLL_INTERVAL_MS, and any
// observed change resets straight to the floor so a busy page never lags.
const BASE_POLL_INTERVAL_MS = 45_000;
const MAX_POLL_INTERVAL_MS = 180_000;
const POLL_BACKOFF_FACTOR = 1.5;

interface PollingOptions {
  /** Refetches everything the page shows. */
  refresh: () => Promise<void>;
  /** Combined fingerprint of what the last refresh loaded. */
  serialize: () => string;
}

/**
 * Polls while the tab is visible. Paused while hidden, skipped while a
 * previous tick is still in flight (a slow dependency-health check must not
 * stack overlapping polls), and cleaned up on unmount.
 */
export function useOverviewPolling({ refresh, serialize }: PollingOptions): void {
  const inFlightRef = useRef(false);
  const lastFingerprintRef = useRef<string | null>(null);
  const nextDelayRef = useRef(BASE_POLL_INTERVAL_MS);

  const pollTick = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      await refresh();
      const fingerprint = serialize();
      const unchanged =
        lastFingerprintRef.current !== null && fingerprint === lastFingerprintRef.current;
      lastFingerprintRef.current = fingerprint;
      nextDelayRef.current = unchanged
        ? Math.min(nextDelayRef.current * POLL_BACKOFF_FACTOR, MAX_POLL_INTERVAL_MS)
        : BASE_POLL_INTERVAL_MS;
    } finally {
      inFlightRef.current = false;
    }
  }, [refresh, serialize]);

  useEffect(() => {
    const poller = createPoller({ tick: pollTick, getDelay: () => nextDelayRef.current });
    const handleVisibility = (): void => {
      if (document.visibilityState === 'hidden') poller.stop();
      else poller.start();
    };

    if (document.visibilityState !== 'hidden') poller.start();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      poller.stop();
    };
  }, [pollTick]);
}
