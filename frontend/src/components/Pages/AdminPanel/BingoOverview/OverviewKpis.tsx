import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import GridViewIcon from '@mui/icons-material/GridView';
import PeopleIcon from '@mui/icons-material/People';
import ScoreboardIcon from '@mui/icons-material/Scoreboard';
import { Box } from '@mui/material';
import type { ReactElement } from 'react';
import { formatDateTime } from './formatDateTime';
import { StatTile } from './StatTile';

interface OverviewKpisProps {
  bingoName: string;
  endDate: string;
  totalPoints: number;
  tilesCompleted: number;
  playerCount: number;
}

export function OverviewKpis({
  bingoName,
  endDate,
  totalPoints,
  tilesCompleted,
  playerCount,
}: OverviewKpisProps): ReactElement {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, width: '100%' }}>
      <StatTile
        icon={<EmojiEventsIcon />}
        label="Bingo"
        value={bingoName}
        sub={formatDateTime(endDate)}
      />
      <StatTile
        icon={<ScoreboardIcon />}
        label="Total Points Scored"
        value={totalPoints.toLocaleString()}
      />
      <StatTile icon={<GridViewIcon />} label="Tiles Completed" value={tilesCompleted} />
      <StatTile icon={<PeopleIcon />} label="Players" value={playerCount} />
    </Box>
  );
}
