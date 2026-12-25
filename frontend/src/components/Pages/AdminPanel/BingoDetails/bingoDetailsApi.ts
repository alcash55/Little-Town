import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { describeApiError } from '../../../../utils/apiError';
import { getApiOrigin } from '../../../../utils/getApiOrigin';

export type NewBingoPayload = {
  name: string;
  start: string;
  end: string;
  size: number;
  numberOfTeams: number;
  teams: string[];
};

/** The last score refresh of an ended bingo. `missing` lists accounts it could not update. */
export type FinalRefresh = { finished: boolean; missing: string[] };

/** Why a planned bingo is past its start date but has not started. */
export type StartWait = {
  /** `found` is false when the hiscores have no such name. */
  accounts: { rsn: string; found: boolean }[];
  /** True once the end date has passed too. */
  ended: boolean;
};

export type BingoConfig = {
  id?: string;
  name: string;
  description?: string;
  status?: string;
  startDate: string;
  endDate: string;
  boardSize: number;
  numberOfTeams?: number;
  teams: string[];
  tasks: string[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  finalRefresh?: FinalRefresh;
  startWait?: StartWait;
  /** Accounts in a started bingo without a starting score. */
  missingBaselines?: string[];
};

interface BingoDetailsJson {
  data?: BingoConfig | null;
}

export const UNREACHABLE_MESSAGE = 'Unable to reach the server. Please try again.';

export type ExistingBingoOutcome =
  | { kind: 'loaded'; bingo: BingoConfig | null }
  | { kind: 'denied' }
  | { kind: 'not-found' }
  | { kind: 'failed'; message: string };

const adminUrl = (): string => `${getApiOrigin()}/api/admin`;

/** GET the active-or-draft bingo, mapping each failure class to its own outcome. */
export async function fetchExistingBingo(): Promise<ExistingBingoOutcome> {
  try {
    const response = await fetchWithAuth(`${adminUrl()}/bingo/details`);
    if (!response.ok) {
      const info = await describeApiError(response, 'Failed to load bingo details');
      // Distinct from "no active bingo yet" — the caller can't see the
      // answer either way, so the form must not render as if there's
      // definitely nothing there (bug-report investigation, prod incident).
      if (info.isPermissionError) return { kind: 'denied' };
      return response.status === 404
        ? { kind: 'not-found' }
        : { kind: 'failed', message: info.message };
    }
    const json: BingoDetailsJson = await response.json();
    return { kind: 'loaded', bingo: json.data ?? null };
  } catch (error) {
    console.error('Unable to get existing Bingo:', error);
    return { kind: 'failed', message: UNREACHABLE_MESSAGE };
  }
}

/** POST new details; throws an Error carrying the API's message on failure. */
export async function sendNewBingo(details: NewBingoPayload): Promise<void> {
  const response = await fetchWithAuth(`${adminUrl()}/bingo/details`, {
    method: 'POST',
    body: JSON.stringify(details),
  });
  if (response.ok) return;
  const info = await describeApiError(response, 'Failed to create bingo details');
  throw new Error(info.message);
}

/** PUT changes to bingo `id`; throws an Error carrying the API's message on failure. */
export async function sendBingoUpdate(id: string, details: Partial<BingoConfig>): Promise<void> {
  const response = await fetchWithAuth(`${adminUrl()}/bingo/${id}`, {
    method: 'PUT',
    body: JSON.stringify(details),
  });
  if (response.ok) return;
  const info = await describeApiError(response, 'Failed to modify bingo details');
  throw new Error(info.message);
}
