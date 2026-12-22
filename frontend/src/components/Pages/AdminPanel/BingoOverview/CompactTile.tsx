import { Box, Stack, Tooltip, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import { appColors } from '../../../../layout/Theme';
import type { Tile } from '../BoardBuilder/useBoardBuilder';
import { compactTileObjective } from './compactTileObjective';

const clampTwoLines = {
  fontSize: 10,
  fontWeight: 600,
  lineHeight: 1.2,
  display: '-webkit-box',
  WebkitLineClamp: 2,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
} as const;

function TileTooltip({ tile }: { tile: Tile }): ReactElement {
  return (
    <Stack spacing={0.25}>
      <Typography variant="caption" sx={{ fontWeight: 600 }}>
        {tile.task}
      </Typography>
      <Typography variant="caption">{tile.type}</Typography>
      <Typography variant="caption">Obj: {compactTileObjective(tile)}</Typography>
      <Typography variant="caption">{tile.points} pts</Typography>
    </Stack>
  );
}

export function CompactTile({ tile }: { tile: Tile }): ReactElement {
  return (
    <Tooltip title={<TileTooltip tile={tile} />} arrow>
      <Box
        sx={{
          background: `linear-gradient(135deg, ${appColors.accent} 0%, rgba(13,13,13,0.86) 100%)`,
          borderRadius: 1,
          p: 0.75,
          cursor: 'default',
          minHeight: 54,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          overflow: 'hidden',
        }}
      >
        <Typography variant="caption" sx={clampTwoLines}>
          {tile.task}
        </Typography>
        <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', fontSize: 9 }}>
          {tile.points}pts
        </Typography>
      </Box>
    </Tooltip>
  );
}
