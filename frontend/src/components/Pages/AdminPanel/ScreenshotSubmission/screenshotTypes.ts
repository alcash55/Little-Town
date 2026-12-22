import type { BingoConfig } from '../BingoDetails/useBingoDetails';
import type { Tile } from '../BoardBuilder/useBoardBuilder';
import type { BingoPlayer, BingoTeam } from '../TeamDrafter/useTeamDrafter';

/**
 * A board tile as returned by GET /bingo/board, extended with the underlying
 * bingo_board_tiles row id.
 *
 * getActiveBingoBoard() in backend/src/db/bingos.ts selects `id, metadata`
 * and maps the row id onto each tile, so `id` is populated in practice. The
 * tile picker still only offers tiles that have an id, as a safety net
 * against ever submitting a fabricated tileId.
 */
export type BoardTile = Tile & { id?: string };

/**
 * Shape of one row from GET /bingo/screenshots/pending.
 *
 * The endpoint returns pending submissions with a short-lived signed image
 * URL each. Field names follow this codebase's camelCase API convention and
 * match the bingo_submissions columns added in
 * 20260708000000_screenshot_submissions.sql (id, image_path -> imageUrl,
 * submitted_by/rsn -> submittedBy, created_at -> submittedAt,
 * discord_message_id -> discordMessageId).
 */
export interface PendingScreenshotSubmission {
  id: string;
  imageUrl: string | null;
  submittedBy: string;
  submittedAt: string;
  discordMessageId?: string;
}

/**
 * Shape of one row from GET /bingo/screenshots/unattributed, the backfill
 * worklist for approved submissions with no player_id. They already count at
 * the team level (GET /bingo/team-stats) and only lack a per-player link.
 */
export interface UnattributedSubmission {
  id: string;
  tileId: string | null;
  tileTask: string | null;
  teamId: string | null;
  teamName: string | null;
  submittedBy: string;
  approvedAt: string | null;
  imageUrl: string | null;
}

export type ReviewAction = 'approve' | 'deny';

/** The in-flight approve or deny request. */
export interface ReviewingState {
  id: string;
  action: ReviewAction;
}

/**
 * The bingo this page resolved via GET /api/admin/bingo/latest. That endpoint
 * (not /bingo/details, which is active or draft only) keeps pending review
 * working after the bingo has ended: pending submissions stay reviewable once
 * it is complete. Only the fields this page renders are kept.
 */
export interface ReviewBingoContext {
  id?: string;
  name: string;
  status?: string;
  endDate: string;
}

/** The `/bingo/latest` bingo, with the team objects the team picker needs. */
export type LatestReviewBingo = BingoConfig & { teamObjects?: BingoTeam[] };

/** One row of GET /bingo/players. Only `player` is needed here. */
export interface PlayersResponseRow {
  player: BingoPlayer;
}
