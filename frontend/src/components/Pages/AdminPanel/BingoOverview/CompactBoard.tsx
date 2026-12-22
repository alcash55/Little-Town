import { Box, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import type { Tile } from '../BoardBuilder/useBoardBuilder';
import { CompactTile } from './CompactTile';

interface CompactBoardProps {
  tiles: Tile[];
  boardSize: number;
}

export function CompactBoard({ tiles, boardSize }: CompactBoardProps): ReactElement {
  const cols = boardSize === 35 ? 5 : 4;
  if (tiles.length === 0) return <Typography variant="body2">Board not set up yet.</Typography>;
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${cols}, 1fr)`,
        gap: 1,
        width: '100%',
      }}
    >
      {tiles.map((tile, i) => (
        <CompactTile key={i} tile={tile} />
      ))}
    </Box>
  );
}
