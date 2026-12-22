import type { FingerprintRecorder } from '../useFingerprints';
import type { BingoConfig } from '../BingoDetails/useBingoDetails';
import type { BingoTeam } from '../TeamDrafter/useTeamDrafter';

/**
 * One row of GET /api/admin/bingo/player-stats. `rsnStale` is true when the
 * player's on-file RSN has an unresolved rsn_change_log entry (the most
 * recent hiscore lookup for it 404'd).
 */
export type PlayerStat = {
  rsn: string;
  teamName: string;
  tilesCompleted: number;
  totalPoints: number;
  /** ISO timestamp of last seen online */
  lastSeen: string | null;
  sideAccounts: string[];
  rsnStale: boolean;
  rsnStaleSince: string | null;
};

/**
 * One row of GET /api/admin/bingo/team-stats. Player stats undercount when an
 * admin approves a screenshot without picking a player, but the tile still
 * counts for the team. unattributedTiles/unattributedPoints isolate that gap.
 */
export type TeamStat = {
  teamId: string;
  teamName: string;
  tilesCompleted: number;
  totalPoints: number;
  unattributedTiles: number;
  unattributedPoints: number;
};

/**
 * Trackable tiles (Kill Count/Experience) whose `task` text could not be
 * mapped to a hiscore metric, so they can never auto-complete as written.
 * Returned beside `data` on GET /api/admin/bingo/team-stats.
 */
export type UnresolvableTile = {
  id: string;
  task: string;
  type: 'Kill Count' | 'Experience';
};

/** GET /api/admin/health/dependencies: bare `{ services: [...] }`, cached ~60s server-side. */
export type DependencyStatus = 'up' | 'degraded' | 'down' | 'unknown';

export type ServiceHealth = {
  id: string;
  label: string;
  status: DependencyStatus;
  latencyMs?: number;
  detail?: string;
  checkedAt: string;
};

/** GET /api/bingo/:bingoId/conflicts: bare `{ conflicts: [...] }`. */
export type ConflictWindow = {
  start: string;
  end: string;
  mainXpGained: number;
  sideXpGained: number;
};

export type PlayerConflict = {
  playerId: string;
  rsn: string;
  sideRsn: string;
  windows: ConflictWindow[];
  severity: 'low' | 'high';
};

/** The bingo details response also carries `teamObjects`, which BingoConfig lacks. */
export type BingoWithTeams = BingoConfig & { teamObjects?: BingoTeam[] };

/**
 * GET /api/admin/bingo/latest: the most recent bingo regardless of status
 * (null only if none ever existed) plus its pending-submission count. This is
 * how the overview finds a bingo that just ended, since /bingo/details only
 * reports active or draft bingos.
 */
export type LatestBingoResponse = {
  bingo: BingoWithTeams | null;
  pendingScreenshots: number;
  historyDeletionAt: string | null;
};

/** Keys of the per-fetch fingerprints the poller compares between ticks. */
export type OverviewFingerprintKey =
  'bingo' | 'playerStats' | 'teamStats' | 'pendingScreenshots' | 'health' | 'conflicts';

export type OverviewRecorder = FingerprintRecorder<OverviewFingerprintKey>;
