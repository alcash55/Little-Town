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
}

export interface ReviewActions {
  reviewing: ReviewingState | null;
  reviewError: Record<string, string>;
  dismissReviewError: (submissionId: string) => void;
  approve: (submissionId: string) => Promise<void>;
  deny: (submissionId: string) => Promise<void>;
}

/** Approve and deny, with the in-flight state and per-submission errors. */
export function useReviewActions({ selections, setPending }: ReviewActionsOptions): ReviewActions {
  const [reviewing, setReviewing] = useState<ReviewingState | null>(null);
  const [reviewError, setReviewError] = useState<Record<string, string>>({});
  const { tileSelection, teamSelection, playerSelection, clearSelections } = selections;

  const review = useCallback(
    async (submissionId: string, action: ReviewAction) => {
      setReviewing({ id: submissionId, action });
      setReviewError((prev) => omitKey(prev, submissionId));

      // Approving 422s server-side without a playerId, so it is sent
      // unconditionally. The Approve button stays disabled until a player is
      // chosen, so a regression there surfaces as a clear 422 instead of a
      // silently unattributed approval.
      const body =
        action === 'approve'
          ? {
              tileId: tileSelection[submissionId],
              teamId: teamSelection[submissionId],
              playerId: playerSelection[submissionId],
            }
          : {};
      const failure = await requestReview({ submissionId, action, body });

      if (failure === null) {
        setPending((prev) => prev.filter((p) => p.id !== submissionId));
        clearSelections(submissionId);
      } else {
        setReviewError((prev) => ({ ...prev, [submissionId]: failure }));
      }
      setReviewing(null);
    },
    [tileSelection, teamSelection, playerSelection, clearSelections, setPending],
  );

  const approve = useCallback((submissionId: string) => review(submissionId, 'approve'), [review]);
  const deny = useCallback((submissionId: string) => review(submissionId, 'deny'), [review]);
  const dismissReviewError = useCallback((submissionId: string) => {
    setReviewError((prev) => omitKey(prev, submissionId));
  }, []);

  return { reviewing, reviewError, dismissReviewError, approve, deny };
}
