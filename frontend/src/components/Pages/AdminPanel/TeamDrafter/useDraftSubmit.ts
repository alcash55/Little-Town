import { useCallback, useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { adminUrl, requestFailure, responseErrorMessage } from './drafterApi';
import { draftsEqual, type DraftItems } from './drafterTypes';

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

type SubmitOutcome =
  | { kind: 'saved' }
  | { kind: 'partial'; failedMessages: string[] }
  | { kind: 'error'; message: string };

interface DraftResponseBody {
  data?: { failed?: unknown } | null;
}

/** The backend answers 200 even when some assignments fail, listing one message per failure. */
function failedMessages(body: DraftResponseBody | null): string[] {
  const failed = body?.data?.failed;
  return Array.isArray(failed) ? failed.map(String) : [];
}

async function postAssignments(assignments: Assignment[]): Promise<SubmitOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/draft'), {
      method: 'POST',
      body: JSON.stringify(assignments),
    });
    if (!res.ok)
      return { kind: 'error', message: String(new Error(await responseErrorMessage(res))) };
    const failed = failedMessages(await res.json().catch(() => null));
    return failed.length ? { kind: 'partial', failedMessages: failed } : { kind: 'saved' };
  } catch (error) {
    return { kind: 'error', message: String(error) };
  }
}

/**
 * The backend words each failure as `Failed to update team for "<rsn>": ...`,
 * so a player counts as failed when their quoted RSN appears in a message.
 */
function partialFailureMessage(assignments: Assignment[], messages: string[]): string {
  const names = assignments
    .map((a) => a.rsn)
    .filter((rsn) => messages.some((message) => message.includes(`"${rsn}"`)));
  const who = names.length ? names.join(', ') : `${messages.length} players`;
  return `Could not save the team for ${who}. Everyone else was saved. Those changes are still unsaved, so submit again to retry.`;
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
  savedDraftItems: DraftItems;
  reloadPlayers: () => Promise<void>;
  onSubmitted: (items: DraftItems) => void;
  /** Runs before the reload, which would otherwise keep unsaved drags. */
  discardDrags: () => void;
  onReset: () => void;
}

/** Submit or reset the team draft. */
export function useDraftSubmit(options: DraftSubmitOptions): DraftSubmitState {
  const { draftItems, savedDraftItems, reloadPlayers, onSubmitted, discardDrags, onReset } =
    options;
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitSuccess] = useState(false);

  const submitDraft = useCallback(async (): Promise<void> => {
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);
    const assignments = toAssignments(draftItems);
    const outcome = await postAssignments(assignments);
    if (outcome.kind === 'saved') {
      setSubmitSuccess(true);
      onSubmitted(draftItems);
      // Refresh so team_id values reflect the saved state
      await reloadPlayers();
    } else if (outcome.kind === 'partial') {
      setSubmitError(partialFailureMessage(assignments, outcome.failedMessages));
      // The reload makes the server layout the saved one. The failed players
      // still differ from it, so they stay unsaved and a resubmit retries them.
      await reloadPlayers();
    } else {
      setSubmitError(outcome.message);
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

  // The banner describes the saved layout, so a later drag retires it.
  const submitSuccess = submitted && draftsEqual(draftItems, savedDraftItems);
  return { submitting, submitError, submitSuccess, submitDraft, resetDraft };
}
