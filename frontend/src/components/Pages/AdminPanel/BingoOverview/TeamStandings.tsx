import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import GridViewIcon from '@mui/icons-material/GridView';
import { Box } from '@mui/material';
import type { ReactElement } from 'react';
import { BoardProgressGauge } from './BoardProgressGauge';
import type { PlayerStat, TeamStat } from './bingoOverviewTypes';
import { OverviewSection } from './OverviewSection';
import { TeamPointsChart } from './TeamPointsChart';

interface TeamStandingsProps {
  playerStats: PlayerStat[];
  teamStats: TeamStat[];
  totalPoints: number;
  pointsPossible: number;
}

export function TeamStandings({
  playerStats,
  teamStats,
  totalPoints,
  pointsPossible,
}: TeamStandingsProps): ReactElement {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 2,
        width: '100%',
        '& > *': { flex: '1 1 380px', minWidth: 300 },
      }}
    >
      <OverviewSection icon={<EmojiEventsIcon />} title="Points by Team">
        <TeamPointsChart playerStats={playerStats} teamStats={teamStats} />
      </OverviewSection>
      <OverviewSection icon={<GridViewIcon />} title="Board Progress">
        <BoardProgressGauge pointsScored={totalPoints} pointsPossible={pointsPossible} />
      </OverviewSection>
    </Box>
  );
}
