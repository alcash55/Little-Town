import { Box } from '@mui/material';
import { alpha } from '@mui/material/styles';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import { appColors } from '../../../layout/Theme';
import type { TileState } from './bingoTileColors';
import { tierValue, type SizeTier } from './tileSizeTier';

interface BingoTileStateBadgeProps {
  state: TileState;
  tier: SizeTier | null;
}

/**
 * The tile's non-color cue: a checkmark when completed, an hourglass when a
 * screenshot is pending review. Two different icons keep the two "achieved
 * something" states from relying on hue alone, even for a color-blind viewer.
 */
export function BingoTileStateBadge({
  state,
  tier,
}: BingoTileStateBadgeProps): React.JSX.Element | null {
  if (state === 'idle') return null;
  const iconSx = { fontSize: tierValue({ xs: 14, sm: 18 }, tier), color: appColors.textPrimary };
  return (
    <Box
      aria-hidden
      sx={(theme) => ({
        position: 'absolute',
        top: 6,
        right: 6,
        width: tierValue({ xs: 20, sm: 26 }, tier),
        height: tierValue({ xs: 20, sm: 26 }, tier),
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: alpha(theme.palette.common.black, 0.35),
        transform: 'rotate(-8deg)',
      })}
    >
      {state === 'completed' ? <TaskAltIcon sx={iconSx} /> : <HourglassTopIcon sx={iconSx} />}
    </Box>
  );
}
