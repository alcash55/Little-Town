import { fetchWithAuth } from '../../../../utils/fetchWithAuth';
import type { BingoPlayer } from '../TeamDrafter/useTeamDrafter';
import type { Tile } from '../BoardBuilder/useBoardBuilder';
import type { PendingScreenshotSubmission } from '../ScreenshotSubmission/screenshotTypes';
import type {
  PlayerConflict,
  PlayerStat,
  ServiceHealth,
  TeamStat,
  UnresolvableTile,
} from './bingoOverviewTypes';
import { adminUrl, bingoUrl } from './overviewFetch';

const HTTP_NOT_FOUND = 404;

/** `items` is null when the request failed and the previous list should stay. */
export interface ListResult<T> {
  items: T[] | null;
  error: string | null;
}

export interface PlayerStatsResult {
  stats: PlayerStat[];
  error: string | null;
  /** Null when nothing was loaded, so the poll fingerprint is left alone. */
  fingerprint: string | null;
}

export interface TeamStatsResult {
  teamStats: TeamStat[];
  unresolvable: UnresolvableTile[];
  fingerprint: string | null;
}

export interface PlayersAndBoard {
  players: BingoPlayer[] | null;
  board: Tile[] | null;
}

interface WrappedPlayer {
  player: BingoPlayer;
}

function isWrappedPlayer(row: BingoPlayer | WrappedPlayer): row is WrappedPlayer {
  return 'player' in row && Boolean(row.player);
}

async function parsePlayers(res: Response): Promise<BingoPlayer[] | null> {
  if (!res.ok) return null;
  const json: { data?: (BingoPlayer | WrappedPlayer)[] | null } = await res.json();
  return (json.data ?? []).map((row) => (isWrappedPlayer(row) ? row.player : row));
}

async function parseBoard(res: Response): Promise<Tile[] | null> {
  if (!res.ok) return null;
  const json: { data?: Tile[] } = await res.json();
  return Array.isArray(json.data) ? json.data : [];
}

/** Non-fatal: a failure leaves both lists as they were. */
export async function requestPlayersAndBoard(): Promise<PlayersAndBoard> {
  try {
    const [playersRes, boardRes] = await Promise.all([
      fetchWithAuth(adminUrl('/bingo/players')),
      fetchWithAuth(adminUrl('/bingo/board')),
    ]);
    return { players: await parsePlayers(playersRes), board: await parseBoard(boardRes) };
  } catch {
    return { players: null, board: null };
  }
}

/**
 * A 404 means the endpoint is not deployed yet and shows the empty state. Any
 * other failure is surfaced so a real backend problem is not silent.
 */
export async function requestPlayerStats(): Promise<PlayerStatsResult> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/player-stats'));
    if (!res.ok) {
      const error =
        res.status === HTTP_NOT_FOUND ? null : `Failed to load player stats (${res.status}).`;
      return { stats: [], error, fingerprint: null };
    }
    const json: { data?: PlayerStat[] } = await res.json();
    const stats = Array.isArray(json.data) ? json.data : [];
    return { stats, error: null, fingerprint: JSON.stringify(stats) };
  } catch {
    return { stats: [], error: 'Failed to load player stats.', fingerprint: null };
  }
}

/** Best-effort: a failure falls back to the player-stats totals. */
export async function requestTeamStats(): Promise<TeamStatsResult> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/team-stats'));
    if (!res.ok) return { teamStats: [], unresolvable: [], fingerprint: null };
    const json: { data?: TeamStat[]; unresolvableTiles?: UnresolvableTile[] } = await res.json();
    const teamStats = Array.isArray(json.data) ? json.data : [];
    const unresolvable = Array.isArray(json.unresolvableTiles) ? json.unresolvableTiles : [];
    return {
      teamStats,
      unresolvable,
      fingerprint: JSON.stringify({ data: teamStats, unresolvable }),
    };
  } catch {
    return { teamStats: [], unresolvable: [], fingerprint: null };
  }
}

/** Non-fatal: null keeps the last known list. */
export async function requestPendingScreenshots(): Promise<PendingScreenshotSubmission[] | null> {
  try {
    const res = await fetchWithAuth(adminUrl('/bingo/screenshots/pending'));
    if (!res.ok) return null;
    const json: { data?: PendingScreenshotSubmission[] } = await res.json();
    return Array.isArray(json.data) ? json.data : [];
  } catch {
    return null;
  }
}

/** GET /health/dependencies, safe to hit on every poll tick. */
export async function requestHealth(): Promise<ListResult<ServiceHealth>> {
  try {
    const res = await fetchWithAuth(adminUrl('/health/dependencies'));
    if (!res.ok) {
      return { items: null, error: `Failed to load dependency health (${res.status}).` };
    }
    const json: { services?: ServiceHealth[] } = await res.json();
    return { items: Array.isArray(json.services) ? json.services : [], error: null };
  } catch {
    return { items: null, error: 'Failed to load dependency health.' };
  }
}

/** GET /api/bingo/:bingoId/conflicts */
export async function requestConflicts(bingoId: string): Promise<ListResult<PlayerConflict>> {
  try {
    const res = await fetchWithAuth(bingoUrl(`/${bingoId}/conflicts`));
    if (!res.ok) return { items: null, error: `Failed to load conflicts (${res.status}).` };
    const json: { conflicts?: PlayerConflict[] } = await res.json();
    return { items: Array.isArray(json.conflicts) ? json.conflicts : [], error: null };
  } catch {
    return { items: null, error: 'Failed to load conflicts.' };
  }
}
