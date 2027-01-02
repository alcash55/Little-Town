import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import GroupsIcon from '@mui/icons-material/Groups';
import { Alert, Button, CircularProgress, Typography } from '@mui/material';
import { useMemo } from 'react';
import type { ReactElement } from 'react';
import PageLayout from '../../../../layout/PageLayout/PageLayout';
import { Countdown } from '../../../Countdown/Countdown';
import type { BingoConfig } from '../BingoDetails/useBingoDetails';
import type { BingoOverviewState } from './useBingoOverview';
import { CompactBoard } from './CompactBoard';
import { OverviewSection } from './OverviewSection';
import { PlannedSummaryCard } from './PlannedSummaryCard';
import { StartWaitAlert } from './StartingScoreAlerts';
import { TeamRoster } from './TeamRoster';

interface PlannedOverviewProps {
  bingo: BingoConfig;
  state: BingoOverviewState;
}

export function PlannedOverview({ bingo, state }: PlannedOverviewProps): ReactElement {
  const { teams, players, board, startError, startingNow, startNow } = state;
  const boardLabel = bingo.boardSize === 16 ? '4×4' : `${bingo.boardSize} tiles`;
  // Memoized so Countdown's effect only re-fires when the date changes.
  const startDate = bingo.startDate;
  const startDateObj = useMemo(() => (startDate ? new Date(startDate) : new Date()), [startDate]);

  return (
    <PageLayout title="Bingo Overview" maxWidth={700}>
      {bingo.startWait && <StartWaitAlert wait={bingo.startWait} />}
      <Countdown targetDate={startDateObj} label="Time until the bingo" />
      <PlannedSummaryCard bingo={bingo} boardLabel={boardLabel} />
      <OverviewSection icon={<GroupsIcon />} title="Teams">
        <TeamRoster teams={teams} players={players} />
      </OverviewSection>
      <OverviewSection
        icon={<EmojiEventsIcon />}
        title="Planned Board"
        subheader={<Typography variant="body2">{boardLabel}</Typography>}
      >
        <CompactBoard tiles={board} boardSize={bingo.boardSize} />
      </OverviewSection>
      {startError && (
        <Alert severity="error" sx={{ width: '100%' }}>
          {startError}
        </Alert>
      )}
      <Button
        variant="outlined"
        color="success"
        disabled={startingNow}
        startIcon={
          startingNow ? <CircularProgress size={16} sx={{ color: 'inherit' }} /> : undefined
        }
        onClick={startNow}
        sx={{ alignSelf: 'center' }}
      >
        {startingNow ? 'Starting…' : 'Start Bingo Now'}
      </Button>
    </PageLayout>
  );
}
