import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import { omitKey } from './omitKey';
import { requestReview } from './screenshotApi';
import type { PendingScreenshotSubmission, ReviewAction, ReviewingState } from './screenshotTypes';

interface Selections {
  tileSelection: Record<string, string>;
  teamSelection: Record<string, string>;
  playerSelection: Record<string, string>;
  clearSelections: (submissionId: string) => void;
}

interface ReviewActionsOptions {
  selections: Selections;
  setPending: Dispatch<SetStateAction<PendingScreenshotSubmission[]>>;
  /** Re-reads the queues after another admin settled a submission first (the manual refresh works). */
  refreshQueues: () => Promise<void>;
}

const ALREADY_REVIEWED_NOTICE =
  'Another admin already reviewed that screenshot. The queue has been refreshed.';

/**
 * Approving 422s server-side without a playerId, so it is sent
 * unconditionally. The Approve button stays disabled until a player is
 * chosen, so a regression there surfaces as a clear 422 instead of a
 * silently unattributed approval.
 */
function approveBody(submissionId: string, selections: Selections) {
  return {
    tileId: selections.tileSelection[submissionId],
    teamId: selections.teamSelection[submissionId],
    playerId: selections.playerSelection[submissionId],
  };
}

export interface ReviewActions {
  reviewing: ReviewingState | null;
  reviewError: Record<string, string>;
  /**
   * Page-level notice, not per card: the refreshed queue no longer holds the
   * card the admin clicked, so a card error would vanish with it.
   */
  reviewConflict: string | null;
  dismissReviewConflict: () => void;
  dismissReviewError: (submissionId: string) => void;
  approve: (submissionId: string) => Promise<void>;
  deny: (submissionId: string) => Promise<void>;
}

/** Approve and deny, with the in-flight state and per-submission errors. */
export function useReviewActions({
  selections,
  setPending,
  refreshQueues,
}: ReviewActionsOptions): ReviewActions {
  const [reviewing, setReviewing] = useState<ReviewingState | null>(null);
  const [reviewError, setReviewError] = useState<Record<string, string>>({});
  const [reviewConflict, setReviewConflict] = useState<string | null>(null);
  const { clearSelections } = selections;

  const review = useCallback(
    async (submissionId: string, action: ReviewAction) => {
      setReviewing({ id: submissionId, action });
      setReviewError((prev) => omitKey(prev, submissionId));
      setReviewConflict(null);

      const body = action === 'approve' ? approveBody(submissionId, selections) : {};
      const failure = await requestReview({ submissionId, action, body });

      if (failure === null) {
        setPending((prev) => prev.filter((p) => p.id !== submissionId));
        clearSelections(submissionId);
      } else if (failure.alreadyReviewed) {
        setReviewConflict(ALREADY_REVIEWED_NOTICE);
        clearSelections(submissionId);
        await refreshQueues();
      } else {
        setReviewError((prev) => ({ ...prev, [submissionId]: failure.message }));
      }
      setReviewing(null);
    },
    [selections, clearSelections, setPending, refreshQueues],
  );

  const approve = useCallback((submissionId: string) => review(submissionId, 'approve'), [review]);
  const deny = useCallback((submissionId: string) => review(submissionId, 'deny'), [review]);
  const dismissReviewError = useCallback((submissionId: string) => {
    setReviewError((prev) => omitKey(prev, submissionId));
  }, []);

  const dismissReviewConflict = useCallback(() => setReviewConflict(null), []);

  return {
    reviewing,
    reviewError,
    reviewConflict,
    dismissReviewConflict,
    dismissReviewError,
    approve,
    deny,
  };
}
