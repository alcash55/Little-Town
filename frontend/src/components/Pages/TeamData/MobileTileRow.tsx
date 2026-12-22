import { Stack, Typography } from '@mui/material';
import { appColors } from '../../../layout/Theme';
import { CELL_STATE_META, getTileCell, tileTarget, tileTypeColor } from './helpers';
import type { PlayerRow, TileInfo } from './useTeamData';

export function MobileTileRow({
  tile,
  player,
}: {
  tile: TileInfo;
  player: PlayerRow;
}): React.JSX.Element {
  const cell = getTileCell(tile, player);
  const meta = CELL_STATE_META[cell.state];
  const Icon = meta.icon;
  const target = tileTarget(tile);
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', py: 0.75 }}>
      <Stack sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          variant="body2"
          sx={{ color: appColors.textPrimary, fontSize: 13, fontWeight: 500 }}
        >
          {tile.task}
        </Typography>
        <Typography variant="caption" sx={{ color: tileTypeColor(tile.type), fontSize: 12 }}>
          {tile.type}
          {target && (
            <Typography
              component="span"
              variant="caption"
              sx={{ color: appColors.mutedText, fontSize: 12 }}
            >
              {' '}
              · {target}
            </Typography>
          )}
        </Typography>
      </Stack>
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
        <Icon aria-hidden sx={{ fontSize: 16, color: meta.color }} />
        <Typography
          variant="caption"
          sx={{ color: appColors.textSecondary, fontSize: 12, whiteSpace: 'nowrap' }}
        >
          {cell.label}
        </Typography>
      </Stack>
    </Stack>
  );
}
