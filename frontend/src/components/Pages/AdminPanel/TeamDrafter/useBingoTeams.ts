import { useState } from 'react';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { describeApiError } from '../../../../utils/apiError';
import { adminUrl, errorText } from './drafterApi';
import type { BingoTeam } from './drafterTypes';

export type BingoOutcome =
  | { kind: 'loaded'; teams: BingoTeam[]; hasBingo: boolean }
  | { kind: 'denied' }
  | { kind: 'failed'; message: string };

// One array for every failed load, so memos keyed on `teams` stay valid.
const NO_TEAMS: BingoTeam[] = [];

interface BingoDetailsBody {
  data?: { teamObjects?: BingoTeam[] } | null;
}

export async function fetchBingoTeams(): Promise<BingoOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/details'));
    if (!res.ok) {
      const info = await describeApiError(res, 'Failed to load bingo details');
      return info.isPermissionError
        ? { kind: 'denied' }
        : { kind: 'failed', message: info.message };
    }
    const json: BingoDetailsBody = await res.json();
    const teams = [...(json.data?.teamObjects ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
    return { kind: 'loaded', teams, hasBingo: Boolean(json.data) };
  } catch (error) {
    return { kind: 'failed', message: errorText(error) };
  }
}

export interface BingoTeamsState {
  teams: BingoTeam[];
  /** False once a load finds that nobody has created a bingo. */
  hasBingo: boolean;
  bingoError: string | null;
  // True when the gating GET (bingo details) 401/403'd. The page shows
  // PageLayout's permission-denied state instead of an empty drafter (same
  // pattern as BingoDetails/BoardBuilder/BingoOverview).
  permissionDenied: boolean;
}

/** The active bingo's team list, or why it could not be loaded. */
export function useBingoTeams(): BingoTeamsState & { applyTeams: (outcome: BingoOutcome) => void } {
  const [outcome, applyTeams] = useState<BingoOutcome>({
    kind: 'loaded',
    teams: [],
    hasBingo: false,
  });
  return {
    teams: outcome.kind === 'loaded' ? outcome.teams : NO_TEAMS,
    hasBingo: outcome.kind !== 'loaded' || outcome.hasBingo,
    bingoError: outcome.kind === 'failed' ? outcome.message : null,
    permissionDenied: outcome.kind === 'denied',
    applyTeams,
  };
}
