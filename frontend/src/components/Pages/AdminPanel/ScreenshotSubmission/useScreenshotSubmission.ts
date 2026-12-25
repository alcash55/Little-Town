import { useFingerprints } from '../useFingerprints';
import type { Attribution } from './useAttribution';
import { useAttribution } from './useAttribution';
import type { ReviewActions } from './useReviewActions';
import { useReviewActions } from './useReviewActions';
import type { ReviewPlayers } from './useReviewPlayers';
import { useReviewPlayers } from './useReviewPlayers';
import type { ReviewQueue, ScreenshotFingerprintKey } from './useReviewQueue';
import { useReviewQueue } from './useReviewQueue';
import type { ReviewSelections } from './useReviewSelections';
import { useReviewSelections } from './useReviewSelections';
import type { ScreenshotLoading } from './useScreenshotLoading';
import { useScreenshotLoading } from './useScreenshotLoading';
import { useScreenshotPolling } from './useScreenshotPolling';
import type { TeamsAndBoard } from './useTeamsAndBoard';
import { useTeamsAndBoard } from './useTeamsAndBoard';
import type { TileOptions } from './useTileOptions';
import { useTileOptions } from './useTileOptions';
import type { UnattributedQueue } from './useUnattributedQueue';
import { useUnattributedQueue } from './useUnattributedQueue';

export type {
  BoardTile,
  PendingScreenshotSubmission,
  ReviewBingoContext,
  UnattributedSubmission,
} from './screenshotTypes';

export type ScreenshotSubmissionState = Pick<
  ReviewQueue,
  'pending' | 'error' | 'permissionDenied'
> &
  Omit<UnattributedQueue, 'setUnattributed' | 'fetchUnattributed'> &
  Omit<TeamsAndBoard, 'board' | 'fetchTeamsAndBoard'> &
  Pick<ReviewPlayers, 'players'> &
  TileOptions &
  Pick<ScreenshotLoading, 'loading' | 'refreshing' | 'refresh'> &
  Attribution &
  Omit<ReviewSelections, 'clearSelections'> &
  ReviewActions;

export function useScreenshotSubmission(): ScreenshotSubmissionState {
  const { record, serialize } = useFingerprints<ScreenshotFingerprintKey>();
  const queue = useReviewQueue(record);
  const worklist = useUnattributedQueue(record);
  const teamsAndBoard = useTeamsAndBoard();
  const { players, fetchPlayers } = useReviewPlayers();
  const { fetchPending } = queue;
  const { fetchUnattributed } = worklist;
  const { fetchTeamsAndBoard } = teamsAndBoard;

  const { loading, refreshing, isRefreshing, refresh } = useScreenshotLoading({
    fetchPending,
    fetchUnattributed,
    fetchTeamsAndBoard,
    fetchPlayers,
  });
  const { clearSelections, ...selections } = useReviewSelections();
  const actions = useReviewActions({
    selections: { ...selections, clearSelections },
    setPending: queue.setPending,
    refreshQueues: refresh,
  });
  useScreenshotPolling({
    fetchPending,
    fetchUnattributed,
    serialize,
    reviewing: actions.reviewing,
    isRefreshing,
  });
  const attribution = useAttribution(worklist.setUnattributed);

  return {
    pending: queue.pending,
    error: queue.error,
    permissionDenied: queue.permissionDenied,
    unattributed: worklist.unattributed,
    unattributedError: worklist.unattributedError,
    dismissUnattributedError: worklist.dismissUnattributedError,
    bingo: teamsAndBoard.bingo,
    teams: teamsAndBoard.teams,
    teamsBoardError: teamsAndBoard.teamsBoardError,
    dismissTeamsBoardError: teamsAndBoard.dismissTeamsBoardError,
    players,
    ...useTileOptions(teamsAndBoard.board),
    loading,
    refreshing,
    refresh,
    ...attribution,
    ...selections,
    ...actions,
  };
}
