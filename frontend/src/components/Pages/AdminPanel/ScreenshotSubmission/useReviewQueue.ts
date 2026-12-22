import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import type { FingerprintRecorder } from '../useFingerprints';
import { requestPending } from './screenshotApi';
import type { PendingScreenshotSubmission } from './screenshotTypes';

export type ScreenshotFingerprintKey = 'pending' | 'unattributed';

export interface ReviewQueue {
  pending: PendingScreenshotSubmission[];
  setPending: Dispatch<SetStateAction<PendingScreenshotSubmission[]>>;
  /** Fatal page-level error from the gating fetch. */
  error: string | null;
  /**
   * True when the gating GET 401/403'd. An admin-only page that shows a
   * generic "Failed to load" alert on a 403 reads as a broken page rather
   * than "you don't have access", so it gets PageLayout's dedicated state.
   */
  permissionDenied: boolean;
  fetchPending: () => Promise<void>;
}

/** The pending-screenshots queue, which is also the page's gating fetch. */
export function useReviewQueue(record: FingerprintRecorder<ScreenshotFingerprintKey>): ReviewQueue {
  const [pending, setPending] = useState<PendingScreenshotSubmission[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  const fetchPending = useCallback(async () => {
    const outcome = await requestPending();
    if (outcome.kind === 'denied') {
      setPermissionDenied(true);
      setError(null);
    } else if (outcome.kind === 'failed') {
      setError(outcome.message);
    } else {
      setPending(outcome.rows);
      setPermissionDenied(false);
      setError(null);
      record('pending', JSON.stringify(outcome.rows));
    }
  }, [record]);

  return { pending, setPending, error, permissionDenied, fetchPending };
}
