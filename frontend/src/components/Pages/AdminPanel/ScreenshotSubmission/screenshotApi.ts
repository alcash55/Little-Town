import { describeApiError } from '../../../../utils/apiError';
import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import { getApiOrigin } from '../../../../utils/getApiOrigin';
import type {
  BoardTile,
  LatestReviewBingo,
  PendingScreenshotSubmission,
  PlayersResponseRow,
  ReviewAction,
  UnattributedSubmission,
} from './screenshotTypes';
import type { BingoPlayer, BingoTeam } from '../TeamDrafter/useTeamDrafter';

function adminUrl(path: string): string {
  return `${getApiOrigin()}/api/admin${path}`;
}

interface ListEnvelope<T> {
  data?: T[] | null;
}

interface LatestEnvelope {
  data?: { bingo?: LatestReviewBingo | null } | null;
}

interface ErrorBody {
  error?: string;
}

function listOf<T>(json: ListEnvelope<T>): T[] {
  return Array.isArray(json.data) ? json.data : [];
}

function messageOf(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}

export type PendingOutcome =
  | { kind: 'loaded'; rows: PendingScreenshotSubmission[] }
  | { kind: 'denied' }
  | { kind: 'failed'; message: string };

export type UnattributedOutcome =
  { kind: 'loaded'; rows: UnattributedSubmission[] } | { kind: 'failed'; message: string };

export interface TeamsAndBoardOutcome {
  /** Null when /bingo/latest answered non-ok, so the previous value stays. */
  latest: { bingo: LatestReviewBingo | null; teams: BingoTeam[] } | null;
  /** Null when /bingo/board answered non-ok. */
  board: BoardTile[] | null;
  /** Set when the whole request failed; otherwise null. */
  error: string | null;
}

/** GET /bingo/screenshots/pending: the gating fetch for the page. */
export async function requestPending(): Promise<PendingOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/screenshots/pending'));
    if (!res.ok) {
      const info = await describeApiError(res, 'Failed to load pending screenshots');
      return info.isPermissionError
        ? { kind: 'denied' }
        : { kind: 'failed', message: info.message };
    }
    const json: ListEnvelope<PendingScreenshotSubmission> = await res.json();
    return { kind: 'loaded', rows: listOf(json) };
  } catch (error) {
    return { kind: 'failed', message: messageOf(error, 'Failed to load pending screenshots.') };
  }
}

/** GET /bingo/screenshots/unattributed: approved submissions with no player. */
export async function requestUnattributed(): Promise<UnattributedOutcome> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/screenshots/unattributed'));
    if (!res.ok) {
      return {
        kind: 'failed',
        message: `Failed to load the attribution worklist (${res.status}).`,
      };
    }
    const json: ListEnvelope<UnattributedSubmission> = await res.json();
    return { kind: 'loaded', rows: listOf(json) };
  } catch (error) {
    return {
      kind: 'failed',
      message: messageOf(error, 'Failed to load the attribution worklist.'),
    };
  }
}

/**
 * GET /bingo/latest and /bingo/board. The bingo resolves via /latest instead
 * of /bingo/details so the team picker keeps populating once the bingo is
 * complete.
 */
export async function requestTeamsAndBoard(): Promise<TeamsAndBoardOutcome> {
  try {
    const [latestRes, boardRes] = await Promise.all([
      fetchWithAuth(adminUrl('/bingo/latest')),
      fetchWithAuth(adminUrl('/bingo/board')),
    ]);
    if (!latestRes.ok && !boardRes.ok) {
      return { latest: null, board: null, error: 'Failed to load teams and board.' };
    }
    let latest: TeamsAndBoardOutcome['latest'] = null;
    if (latestRes.ok) {
      const json: LatestEnvelope = await latestRes.json();
      const bingo = json.data?.bingo ?? null;
      const teams = [...(bingo?.teamObjects ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
      latest = { bingo, teams };
    }
    let board: BoardTile[] | null = null;
    if (boardRes.ok) {
      const json: ListEnvelope<BoardTile> = await boardRes.json();
      board = listOf(json);
    }
    return { latest, board, error: null };
  } catch (error) {
    return {
      latest: null,
      board: null,
      error: messageOf(error, 'Failed to load teams and board.'),
    };
  }
}

/** GET /bingo/players, or null on any failure (the picker just stays empty). */
export async function requestPlayers(): Promise<BingoPlayer[] | null> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/players'));
    if (!res.ok) return null;
    const json: ListEnvelope<PlayersResponseRow> = await res.json();
    return listOf(json).map((row) => row.player);
  } catch {
    return null;
  }
}

interface SubmissionBody {
  tileId?: string;
  teamId?: string;
  playerId?: string;
}

/** The server's error text, falling back to the status text. */
async function failureMessage(res: Response): Promise<string> {
  try {
    const body: ErrorBody = await res.json();
    return body.error ?? res.statusText;
  } catch {
    return res.statusText;
  }
}

interface ReviewRequest {
  submissionId: string;
  action: ReviewAction;
  body: SubmissionBody;
}

export interface ReviewFailure {
  message: string;
  /**
   * The server answered 409: the submission already left pending, so another
   * admin (or an earlier click) got there first.
   */
  alreadyReviewed: boolean;
}

/** Resolves to the failure, or null on success. */
export async function requestReview({
  submissionId,
  action,
  body,
}: ReviewRequest): Promise<ReviewFailure | null> {
  try {
    const res = await fetchWithAuth(adminUrl(`/bingo/screenshots/${submissionId}/${action}`), {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (res.ok) return null;
    return { message: await failureMessage(res), alreadyReviewed: res.status === 409 };
  } catch (error) {
    return { message: messageOf(error, `Failed to ${action} screenshot.`), alreadyReviewed: false };
  }
}

/** PATCH .../attribute. Resolves to an error message, or null on success. */
export async function requestAttribution(
  submissionId: string,
  playerId: string,
): Promise<string | null> {
  try {
    const res = await fetchWithAuth(adminUrl(`/bingo/screenshots/${submissionId}/attribute`), {
      method: 'PATCH',
      body: JSON.stringify({ playerId }),
    });
    return res.ok ? null : await failureMessage(res);
  } catch (error) {
    return messageOf(error, 'Failed to attribute submission.');
  }
}
