import { useCallback, useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { adminUrl, requestFailure, responseErrorMessage } from './drafterApi';
import { draftsEqual, type BingoTeam, type DraftItems } from './drafterTypes';
import { missingTeamsMessage, partialFailureMessage, type DraftAttempt } from './submitMessages';
import type { ReloadRoster } from './useRosterLoad';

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
  | { kind: 'rejected'; message: string }
  | { kind: 'unreachable'; message: string };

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
      return { kind: 'rejected', message: String(new Error(await responseErrorMessage(res))) };
    const failed = failedMessages(await res.json().catch(() => null));
    return failed.length ? { kind: 'partial', failedMessages: failed } : { kind: 'saved' };
  } catch (error) {
    return { kind: 'unreachable', message: String(error) };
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
  teams: BingoTeam[];
  draftItems: DraftItems;
  savedDraftItems: DraftItems;
  reloadPlayers: ReloadRoster;
  onSubmitted: (items: DraftItems) => void;
  /** Runs before the reload, which would otherwise keep unsaved drags. */
  discardDrags: () => void;
  onReset: () => void;
}

/** Reloads the roster after a failed submit and says what the admin can do about it. */
async function explainFailure(input: {
  outcome: Exclude<SubmitOutcome, { kind: 'saved' }>;
  attempt: DraftAttempt;
  reloadPlayers: ReloadRoster;
}): Promise<string> {
  const { outcome, attempt, reloadPlayers } = input;
  if (outcome.kind === 'unreachable') return outcome.message;
  // The reload makes the server layout the saved one. Players that failed
  // still differ from it, so they stay unsaved and a resubmit retries them. It
  // also drops a team another admin deleted, which would otherwise stay on the
  // board and get every resubmit rejected.
  const fresh = await reloadPlayers();
  if (outcome.kind === 'partial') {
    return partialFailureMessage({ ...attempt, failures: outcome.failedMessages, fresh });
  }
  return (fresh && missingTeamsMessage({ ...attempt, fresh })) ?? outcome.message;
}

/** Submit or reset the team draft. */
export function useDraftSubmit(options: DraftSubmitOptions): DraftSubmitState {
  const { teams, draftItems, savedDraftItems, reloadPlayers } = options;
  const { onSubmitted, discardDrags, onReset } = options;
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitSuccess] = useState(false);

  const submitDraft = useCallback(async (): Promise<void> => {
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);
    const outcome = await postAssignments(toAssignments(draftItems));
    if (outcome.kind === 'saved') {
      setSubmitSuccess(true);
      onSubmitted(draftItems);
      // Refresh so team_id values reflect the saved state
      await reloadPlayers();
    } else {
      const attempt = { submitted: draftItems, saved: savedDraftItems, teams };
      setSubmitError(await explainFailure({ outcome, attempt, reloadPlayers }));
    }
    setSubmitting(false);
  }, [teams, draftItems, savedDraftItems, reloadPlayers, onSubmitted]);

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
