import { useCallback, useEffect, useRef } from 'react';
import { createPoller } from '../BingoOverview/overviewPoller';
import type { ReviewingState } from './screenshotTypes';

/** Auto-poll floor for the pending screenshots. */
const POLL_INTERVAL_MS = 45_000;
// An idle admin tab used to poll at this same flat interval forever, whether
// or not the worklist had changed. Consecutive unchanged ticks now back off
// to this cap, and any change resets to the floor.
const MAX_POLL_INTERVAL_MS = 180_000;
const POLL_BACKOFF_FACTOR = 1.5;

interface PollingOptions {
  fetchPending: () => Promise<void>;
  fetchUnattributed: () => Promise<void>;
  serialize: () => string;
  reviewing: ReviewingState | null;
  isRefreshing: () => boolean;
}

/**
 * Polls the pending and unattributed lists. A tick is skipped (and retried
 * at the same delay, since no observation was made) while the tab is hidden,
 * a review is in flight, or a manual refresh is running.
 */
export function useScreenshotPolling({
  fetchPending,
  fetchUnattributed,
  serialize,
  reviewing,
  isRefreshing,
}: PollingOptions): void {
  /** Mirrors `reviewing` so the poller is not rebuilt on every review. */
  const reviewingRef = useRef(reviewing);
  const lastFingerprintRef = useRef<string | null>(null);
  const nextDelayRef = useRef(POLL_INTERVAL_MS);

  useEffect(() => {
    reviewingRef.current = reviewing;
  }, [reviewing]);

  const tick = useCallback(async () => {
    if (document.visibilityState === 'hidden' || reviewingRef.current || isRefreshing()) return;

    await Promise.all([fetchPending(), fetchUnattributed()]);

    const fingerprint = serialize();
    const unchanged =
      lastFingerprintRef.current !== null && fingerprint === lastFingerprintRef.current;
    lastFingerprintRef.current = fingerprint;
    nextDelayRef.current = unchanged
      ? Math.min(nextDelayRef.current * POLL_BACKOFF_FACTOR, MAX_POLL_INTERVAL_MS)
      : POLL_INTERVAL_MS;
  }, [fetchPending, fetchUnattributed, serialize, isRefreshing]);

  useEffect(() => {
    const poller = createPoller({ tick, getDelay: () => nextDelayRef.current });
    poller.start();
    return poller.stop;
  }, [tick]);
}
