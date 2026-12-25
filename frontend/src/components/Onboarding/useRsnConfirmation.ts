import { useCallback, useRef, useState } from 'react';
import { useMountedRef } from './useMountedRef';
import { requestRsnClaim, type RsnClaimResponse } from './requestRsnClaim';

/**
 * After this many consecutive claim-service failures (network error, or an
 * HTTP status this step doesn't have a specific mapping for — anything
 * that isn't the frozen contract's 200/422 RSN_NOT_FOUND/409 RSN_TAKEN
 * TEAM-BRIEF.md Sprint 11 Track B #3) for the same typed RSN, stop making
 * the user retry forever and offer to continue unverified. A backend outage
 * (or, pre-merge, Track A's endpoint not existing yet) isn't something the
 * user can fix, and blocking onboarding on it is worse than letting them
 * through untracked (same soft-pass contract Sprint 10 shipped for the old
 * hiscores-only check).
 */
export const SOFT_PASS_AFTER_FAILURES = 2;

export type RsnValidationStatus =
  'idle' | 'validating' | 'valid' | 'invalid' | 'taken' | 'down' | 'soft-passed';

export interface AccountIdentity {
  username?: string | null;
  nickname?: string | null;
}

const normalizeForComparison = (value: string) => value.trim().toLowerCase();

/**
 * Strips any roster-sourced RSN suggestion that matches the signed-in
 * user's own username/nickname (case-insensitive, whitespace-trimmed)
 * before it ever reaches the Autocomplete's `options`.
 *
 * Root cause (TEAM-BRIEF.md Sprint 11 Track B #1): nothing upstream
 * guarantees a `bingo_players.rsn` row surfaced by `my-team-data` isn't
 * text an admin happened to type into Team Drafter's free-text RSN field
 * that collides with a user's account name (e.g. testing shorthand, or a
 * copy/paste mistake) — there is no user<->player link in the schema today
 * (Track A's own investigation confirms this). RsnStep used to trust every
 * roster entry as a legitimate "this is you" suggestion with no check
 * against the viewer's own account fields, which is what let a username or
 * nickname surface as if it were a confirmed RSN. This filter is
 * defense-in-depth at the last mile: whatever the roster contains,
 * account-derived text never reaches the picker.
 */
export function filterAccountDerivedRsns(
  candidates: readonly string[],
  account: AccountIdentity | null | undefined,
): string[] {
  const blocked = new Set(
    [account?.username, account?.nickname]
      .filter((value): value is string => !!value && value.trim().length > 0)
      .map(normalizeForComparison),
  );
  if (blocked.size === 0) return [...candidates];
  return candidates.filter((candidate) => !blocked.has(normalizeForComparison(candidate)));
}

/** The name belongs to another login, or to another player in this bingo. */
const TAKEN_CODES = new Set(['RSN_TAKEN', 'MAIN_IS_A_SIDE_ACCOUNT', 'MAIN_IS_REGISTERED']);

/**
 * Maps a `POST /api/onboarding/rsn` response onto the step's status enum,
 * per the frozen contract (TEAM-BRIEF.md "Frozen contract" section):
 *   - 200                              -> 'valid' (account link saved)
 *   - 422 { code: 'RSN_NOT_FOUND' }    -> 'invalid'
 *   - 409 with a TAKEN_CODES code      -> 'taken'
 *   - anything else (network error,
 *     unmapped status/code, service
 *     down, or Track A not merged yet) -> 'down'
 * Pure and synchronous so it's unit-testable without mocking `fetch`.
 */
export function classifyClaimStatus(
  httpStatus: number,
  code?: string,
): Exclude<RsnValidationStatus, 'idle' | 'validating' | 'soft-passed'> {
  if (httpStatus === 200) return 'valid';
  if (httpStatus === 422 && code === 'RSN_NOT_FOUND') return 'invalid';
  if (httpStatus === 409 && code && TAKEN_CODES.has(code)) return 'taken';
  return 'down';
}

export type RsnConfirmation = {
  /** Current input, replaced with the canonical name after a successful connection. */
  selected: string | null;
  status: RsnValidationStatus;
  /** Consecutive claim-service-error count for the current `selected` RSN — drives the soft-pass offer. */
  failures: number;
  /** True once the claim endpoint has confirmed `selected` was already tracked before this call (informational only). */
  alreadyTracked: boolean;
  /** Whichever reason makes Next safe to enable for this step: a saved account link or an explicit soft-pass. */
  confirmed: boolean;
  edit: (value: string | null) => void;
  commit: (value: string | null) => void;
  retry: () => void;
  softPass: () => void;
};

interface ClaimState {
  selected: string | null;
  status: RsnValidationStatus;
  failures: number;
  alreadyTracked: boolean;
}

const IDLE_CLAIM: ClaimState = {
  selected: null,
  status: 'idle',
  failures: 0,
  alreadyTracked: false,
};

/** Folds a claim response (null means the request failed) into the next state. */
function applyClaimResponse(prev: ClaimState, response: RsnClaimResponse | null): ClaimState {
  const outcome = response ? classifyClaimStatus(response.httpStatus, response.code) : 'down';
  if (!response || outcome === 'down') {
    return { ...prev, failures: prev.failures + 1, status: 'down' };
  }
  // Reflect the server's canonical form (e.g. hiscores-correct
  // capitalization) back into the field rather than leaving whatever
  // casing the user typed.
  const canonical = outcome === 'valid' && response.rsn ? response.rsn : prev.selected;
  return {
    selected: canonical,
    status: outcome,
    failures: 0,
    alreadyTracked: outcome === 'valid' && response.alreadyTracked,
  };
}

/**
 * Owns the "Confirm your RuneScape name" step's claim state, lifted out of
 * RsnStep so it survives Back/Next remounts of the step component (the
 * Wizard only renders the active step) instead of losing the user's typed
 * name, and so it doubles as the single source of truth OnboardingWizard
 * reads to gate the Next button.
 *
 * Editing only updates the input and invalidates old requests. An explicit
 * commit (Find and connect or Enter) validates and saves the account link.
 * Bingo registration is optional and does not gate onboarding. A 200 means
 * the account link is saved even when tracked is false.
 */
export function useRsnConfirmation(): RsnConfirmation {
  const [state, setState] = useState<ClaimState>(IDLE_CLAIM);
  // Guards a slow/late claim response landing after the user has since
  // committed a different name, and against setting state after unmount
  // (dialog closed mid-request).
  const requestIdRef = useRef(0);
  const mountedRef = useMountedRef();

  const runClaim = useCallback(
    async (rsn: string) => {
      const thisRequest = ++requestIdRef.current;
      setState((prev) => ({ ...prev, status: 'validating' }));
      const response = await requestRsnClaim(rsn);
      if (!mountedRef.current || requestIdRef.current !== thisRequest) return;
      setState((prev) => applyClaimResponse(prev, response));
    },
    [mountedRef],
  );

  const edit = useCallback((value: string | null) => {
    requestIdRef.current += 1;
    setState({ ...IDLE_CLAIM, selected: value ? value : null });
  }, []);

  const commit = useCallback(
    (value: string | null) => {
      const trimmed = value?.trim();
      const next = trimmed ? trimmed : null;
      setState({ ...IDLE_CLAIM, selected: next });
      if (!next) {
        requestIdRef.current += 1; // invalidate any in-flight claim for the previous value
        return;
      }
      void runClaim(next);
    },
    [runClaim],
  );

  const { selected, status } = state;
  const retry = useCallback(() => {
    if (selected) void runClaim(selected);
  }, [selected, runClaim]);

  const softPass = useCallback(() => setState((prev) => ({ ...prev, status: 'soft-passed' })), []);

  return {
    ...state,
    confirmed: status === 'valid' || status === 'soft-passed',
    edit,
    commit,
    retry,
    softPass,
  };
}
