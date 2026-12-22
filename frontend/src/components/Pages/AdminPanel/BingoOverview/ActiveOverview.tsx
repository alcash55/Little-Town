import type { ReactElement } from 'react';
import PageLayout from '../../../../layout/PageLayout/PageLayout';
import type { BingoConfig } from '../BingoDetails/useBingoDetails';
import { EndBingoDialog } from './EndBingoDialog';
import { OverviewBanners } from './OverviewBanners';
import { OverviewControls } from './OverviewControls';
import { OverviewDetailSections } from './OverviewDetailSections';
import { OverviewKpis } from './OverviewKpis';
import { overviewTotals } from './overviewTotals';
import { TeamStandings } from './TeamStandings';
import { TimeRemainingCard } from './TimeRemainingCard';
import type { BingoOverviewState } from './useBingoOverview';

interface ActiveOverviewProps {
  bingo: BingoConfig;
  state: BingoOverviewState;
}

export function ActiveOverview({ bingo, state }: ActiveOverviewProps): ReactElement {
  const { totalPoints, tilesCompleted, pointsPossible } = overviewTotals(state);

  return (
    <PageLayout title="Bingo Overview" maxWidth="full">
      <OverviewBanners bingo={bingo} state={state} />
      <OverviewKpis
        bingoName={bingo.name}
        endDate={bingo.endDate}
        totalPoints={totalPoints}
        tilesCompleted={tilesCompleted}
        playerCount={state.players.length}
      />
      <TeamStandings
        playerStats={state.playerStats}
        teamStats={state.teamStats}
        totalPoints={totalPoints}
        pointsPossible={pointsPossible}
      />
      <OverviewDetailSections state={state} />
      <TimeRemainingCard endDate={bingo.endDate} isComplete={state.isComplete} />
      <OverviewControls state={state} />
      <EndBingoDialog bingoName={bingo.name} state={state} />
    </PageLayout>
  );
}
