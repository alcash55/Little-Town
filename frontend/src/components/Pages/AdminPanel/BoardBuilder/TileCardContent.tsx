import type { ReactElement } from 'react';
import { CardContent, Stack, Typography } from '@mui/material';
import type { Tile } from './boardTiles';
import { tileObjective } from './tileObjective';

export function TileCardContent({ tile }: { tile: Tile }): ReactElement {
  return (
    <CardContent>
      <Stack>
        <Typography variant="body1">Type: {tile.type}</Typography>
        <Typography variant="body1">Points: {tile.points}</Typography>
        <Typography variant="body1">Objective: {tileObjective(tile)}</Typography>
      </Stack>
    </CardContent>
  );
}
