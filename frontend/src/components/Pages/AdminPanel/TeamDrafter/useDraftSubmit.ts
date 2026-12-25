import { useCallback, useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { adminUrl, requestFailure, responseErrorMessage } from './drafterApi';
import type { DraftItems } from './drafterTypes';

interface Assignment {
  rsn: string;
  teamId: string | null;
}

/** One assignment per drafted RSN; players left in the pool get teamId: null. */
function toAssignments(draftItems: DraftItems): Assignment[] {
  return Object.entries(draftItems).flatMap(([containerId, rsns]) =>
    rsns.map((rsn) => ({ rsn, teamId: containerId === 'pool' ? null : containerId })),
  );
}

async function postAssignments(assignments: Assignment[]): Promise<string | null> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/draft'), {
      method: 'POST',
      body: JSON.stringify(assignments),
    });
    if (res.ok) return null;
    return String(new Error(await responseErrorMessage(res)));
  } catch (error) {
    return String(error);
  }
}

export interface DraftSubmitState {
  submitting: boolean;
  submitError: string | null;
  submitSuccess: boolean;
  submitDraft: () => Promise<void>;
  resetDraft: () => Promise<void>;
}

interface DraftSubmitOptions {
  draftItems: DraftItems;
  reloadPlayers: () => Promise<void>;
  onSubmitted: (items: DraftItems) => void;
  /** Runs before the reload, which would otherwise keep unsaved drags. */
  discardDrags: () => void;
  onReset: () => void;
}

/** Submit or reset the team draft. */
export function useDraftSubmit(options: DraftSubmitOptions): DraftSubmitState {
  const { draftItems, reloadPlayers, onSubmitted, discardDrags, onReset } = options;
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const submitDraft = useCallback(async (): Promise<void> => {
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);
    const failure = await postAssignments(toAssignments(draftItems));
    if (failure === null) {
      setSubmitSuccess(true);
      onSubmitted(draftItems);
      // Refresh so team_id values reflect the saved state
      await reloadPlayers();
    } else {
      setSubmitError(failure);
    }
    setSubmitting(false);
  }, [draftItems, reloadPlayers, onSubmitted]);

  const resetDraft = useCallback(async (): Promise<void> => {
    setSubmitError(null);
    setSubmitSuccess(false);
    const failure = await requestFailure(adminUrl('/bingo/draft'), { method: 'DELETE' });
    if (failure) {
      console.error('resetDraft failed', { error: failure });
      setSubmitError('Could not reset the teams. Please try again.');
      return;
    }
    discardDrags();
    await reloadPlayers();
    onReset();
  }, [reloadPlayers, discardDrags, onReset]);

  return { submitting, submitError, submitSuccess, submitDraft, resetDraft };
}
