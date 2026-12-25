import { Alert } from '@mui/material';
import type { ReactElement } from 'react';
import type { BingoConfig } from '../BingoDetails/useBingoDetails';
import type { BingoOverviewState } from './useBingoOverview';
import {
  AttributionGapAlert,
  EndedPendingAlert,
  HistoryDeletionAlert,
  PendingReviewAlert,
  StaleRsnAlert,
  UnresolvableTilesAlert,
} from './OverviewAlerts';
import { FinalScoresAlert } from './FinalScoresAlert';
import { MissingBaselinesAlert } from './StartingScoreAlerts';
import { overviewTotals } from './overviewTotals';

interface OverviewBannersProps {
  bingo: BingoConfig;
  state: BingoOverviewState;
}

function RefreshMessage({ state }: { state: BingoOverviewState }): ReactElement | null {
  const { refreshStatsMessage, clearRefreshStatsMessage } = state;
  if (!refreshStatsMessage) return null;
  return (
    <Alert
      severity={refreshStatsMessage.startsWith('Failed') ? 'error' : 'success'}
      onClose={clearRefreshStatsMessage}
      sx={{ width: '100%' }}
    >
      {refreshStatsMessage}
    </Alert>
  );
}

function HistoryBanner({ bingo, state }: OverviewBannersProps): ReactElement | null {
  if (!state.isComplete || !state.historyDeletionAt) return null;
  return <HistoryDeletionAlert bingoName={bingo.name} deletionAt={state.historyDeletionAt} />;
}

function EndedBanner({ state }: { state: BingoOverviewState }): ReactElement | null {
  if (!state.isComplete || state.latestPendingCount <= 0) return null;
  return <EndedPendingAlert count={state.latestPendingCount} />;
}

function DataBanners({ state }: { state: BingoOverviewState }): ReactElement {
  const { staleCount, unattributedTiles } = overviewTotals(state);
  return (
    <>
      {state.pendingScreenshots.length > 0 && (
        <PendingReviewAlert count={state.pendingScreenshots.length} />
      )}
      {staleCount > 0 && <StaleRsnAlert count={staleCount} />}
      {state.playerStatsError && (
        <Alert severity="warning" sx={{ width: '100%' }}>
          {state.playerStatsError}
        </Alert>
      )}
      {unattributedTiles > 0 && <AttributionGapAlert count={unattributedTiles} />}
      {state.unresolvableTiles.length > 0 && (
        <UnresolvableTilesAlert tiles={state.unresolvableTiles} />
      )}
    </>
  );
}

function BaselineBanner({ bingo, state }: OverviewBannersProps): ReactElement | null {
  if (!bingo.missingBaselines?.length) return null;
  return <MissingBaselinesAlert names={bingo.missingBaselines} ended={state.isComplete} />;
}

export function OverviewBanners({ bingo, state }: OverviewBannersProps): ReactElement {
  return (
    <>
      <HistoryBanner bingo={bingo} state={state} />
      {state.isComplete && bingo.finalRefresh && <FinalScoresAlert refresh={bingo.finalRefresh} />}
      <BaselineBanner bingo={bingo} state={state} />
      <RefreshMessage state={state} />
      <EndedBanner state={state} />
      <DataBanners state={state} />
    </>
  );
}
