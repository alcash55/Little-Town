import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import type { FingerprintRecorder } from '../useFingerprints';
import { requestUnattributed } from './screenshotApi';
import type { UnattributedSubmission } from './screenshotTypes';
import type { ScreenshotFingerprintKey } from './useReviewQueue';

export interface UnattributedQueue {
  unattributed: UnattributedSubmission[];
  setUnattributed: Dispatch<SetStateAction<UnattributedSubmission[]>>;
  /**
   * Non-fatal, shown as a dismissible alert. A failed load must never look
   * like "nothing to attribute", or real unattributed submissions could
   * stay invisible to an admin.
   */
  unattributedError: string | null;
  dismissUnattributedError: () => void;
  fetchUnattributed: () => Promise<void>;
}

/** The attribution backfill worklist: approved submissions with no player. */
export function useUnattributedQueue(
  record: FingerprintRecorder<ScreenshotFingerprintKey>,
): UnattributedQueue {
  const [unattributed, setUnattributed] = useState<UnattributedSubmission[]>([]);
  const [unattributedError, setUnattributedError] = useState<string | null>(null);

  const fetchUnattributed = useCallback(async () => {
    const outcome = await requestUnattributed();
    if (outcome.kind === 'failed') {
      setUnattributedError(outcome.message);
      return;
    }
    setUnattributed(outcome.rows);
    setUnattributedError(null);
    record('unattributed', JSON.stringify(outcome.rows));
  }, [record]);

  const dismissUnattributedError = useCallback(() => setUnattributedError(null), []);

  return {
    unattributed,
    setUnattributed,
    unattributedError,
    dismissUnattributedError,
    fetchUnattributed,
  };
}
