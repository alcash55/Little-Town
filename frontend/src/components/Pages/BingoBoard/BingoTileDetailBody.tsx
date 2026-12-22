import { Box, Chip, Stack, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import StarIcon from '@mui/icons-material/Star';
import { appColors } from '../../../layout/Theme';
import type { TileState } from './bingoTileColors';
import type { BingoTileType } from './bingoTileFormat';
import { BingoTileStatusChip } from './BingoTileStatusChip';
import type { BingoTileVisual } from './useBingoTileVisual';

interface BingoTileDetailBodyProps {
  task: string;
  pointsLabel: string;
  type: BingoTileType | undefined;
  target: string | null;
  state: TileState;
  myTeamName: string | undefined;
  visual: BingoTileVisual;
}

const outlinedChipSx = { borderColor: appColors.cardBorder, color: appColors.textSecondary };

export function BingoTileDetailBody(props: BingoTileDetailBodyProps): React.JSX.Element {
  const { task, pointsLabel, type, target, state, myTeamName, visual } = props;
  return (
    <>
      {visual.hasVisual && (
        <Box
          component="img"
          src={visual.src}
          alt=""
          aria-hidden
          onError={visual.onError}
          sx={{
            display: 'block',
            width: '100%',
            maxHeight: 160,
            objectFit: 'contain',
            mb: 2,
            // Same crisp-upscale treatment as the tile itself for the
            // GE-sprite fallback.
            imageRendering: visual.hasArt ? undefined : 'pixelated',
          }}
        />
      )}
      <Typography variant="body1" sx={{ mb: 2 }}>
        {task}
      </Typography>
      <Stack direction="row" spacing={1} sx={{ mb: 2, flexWrap: 'wrap', gap: 1 }}>
        <Chip
          icon={<StarIcon sx={{ color: '#FFD700 !important' }} />}
          label={pointsLabel}
          sx={{ bgcolor: alpha('#FFD700', 0.14), color: appColors.textPrimary, fontWeight: 600 }}
        />
        {type && <Chip label={type} variant="outlined" sx={outlinedChipSx} />}
        {target && <Chip label={target} variant="outlined" sx={outlinedChipSx} />}
      </Stack>
      <BingoTileStatusChip state={state} myTeamName={myTeamName} />
    </>
  );
}
