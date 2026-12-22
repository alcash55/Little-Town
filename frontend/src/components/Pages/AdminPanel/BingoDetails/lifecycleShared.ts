import { describeApiError } from '../../../../utils/apiError';
import { getApiOrigin } from '../../../../utils/getApiOrigin';

export const BASE_URL = `${getApiOrigin()}/api/admin`;

export type LifecycleBingo = { id: string; name: string; status?: string };

export type PurgedCounts = {
  teams: number;
  tiles: number;
  players: number;
  submissions: number;
  storageObjects: number;
};

// `name` is snapshotted from the bingo at the moment it ended, not read live
// off the mirror when rendered — a later Delete/Clone in the same session
// advances (or nulls) that mirror, which must not retroactively blank out or
// change an already-shown End Early success message (bug caught in browser
// verification: chaining End -> Clone -> Delete left "Ended "" early." on
// screen once the mirror had moved on).
export type EndResult = { name: string; endedAt: string; pendingScreenshots: number };
export type CloneResult = { id: string; name: string; tilesCloned: number };
export type CloneInput = { name: string; startDate: string; endDate: string };


export type SetBingo = (update: (current: LifecycleBingo | null) => LifecycleBingo | null) => void;

export interface ActionOptions {
  bingo: LifecycleBingo | null;
  setBingo: SetBingo;
  onChanged: () => void | Promise<void>;
}

const UNREACHABLE = 'Unable to reach the server. Please try again.';

export function errorMessage(cause: unknown): string {
  return cause instanceof Error ? cause.message : UNREACHABLE;
}

export async function failFromResponse(res: Response, fallback: string): Promise<never> {
  const info = await describeApiError(res, fallback);
  throw new Error(info.message);
}
