import { describeApiError } from '../../../../utils/apiError';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import type { BingoWithTeams, LatestBingoResponse } from './bingoOverviewTypes';
import { adminUrl } from './overviewFetch';

export type LatestOutcome =
  | { kind: 'denied' }
  | { kind: 'failed'; message: string }
  | { kind: 'threw'; message: string }
  | { kind: 'loaded'; data: LatestBingoResponse | null };

export type DetailsOutcome =
  | { kind: 'denied' }
  | { kind: 'failed'; message: string }
  | { kind: 'threw'; message: string }
  /** The endpoint answered 404, so the caller should try /bingo/latest. */
  | { kind: 'missing' }
  /** The endpoint answered ok with no bingo, so the caller should try /bingo/latest. */
  | { kind: 'empty' }
  | { kind: 'loaded'; data: BingoWithTeams };

interface DataEnvelope<T> {
  data?: T | null;
}

const HTTP_NOT_FOUND = 404;

/** GET /bingo/latest: resolves "the bingo" once /bingo/details reports none. */
export async function requestLatest(): Promise<LatestOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/latest'));
    if (!res.ok) {
      const info = await describeApiError(res, 'Failed to load bingo status');
      return info.isPermissionError
        ? { kind: 'denied' }
        : { kind: 'failed', message: info.message };
    }
    const json: DataEnvelope<LatestBingoResponse> = await res.json();
    return { kind: 'loaded', data: json.data ?? null };
  } catch {
    return { kind: 'threw', message: 'Failed to load bingo status.' };
  }
}

/** GET /bingo/details: active or draft bingos only. */
export async function requestDetails(): Promise<DetailsOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/details'));
    if (!res.ok) {
      const info = await describeApiError(res, 'Failed to load bingo details');
      if (info.isPermissionError) return { kind: 'denied' };
      if (res.status !== HTTP_NOT_FOUND) return { kind: 'failed', message: info.message };
      return { kind: 'missing' };
    }
    const json: DataEnvelope<BingoWithTeams> = await res.json();
    return json.data ? { kind: 'loaded', data: json.data } : { kind: 'empty' };
  } catch {
    return { kind: 'threw', message: 'Failed to load bingo details.' };
  }
}
