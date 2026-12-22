import { Box, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import StarIcon from '@mui/icons-material/Star';
import { appColors } from '../../../layout/Theme';
import { formatCompact } from './bingoTileFormat';
import { tierValue, type SizeTier } from './tileSizeTier';

interface BingoTilePointsBadgeProps {
  points: number;
  hasVisual: boolean;
  tier: SizeTier | null;
}

/** Points badge, always shown, top-left. */
export function BingoTilePointsBadge({
  points,
  hasVisual,
  tier,
}: BingoTilePointsBadgeProps): React.JSX.Element {
  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        top: 6,
        left: 6,
        display: 'flex',
        alignItems: 'center',
        gap: 0.4,
        px: 0.7,
        py: 0.2,
        borderRadius: 4,
        bgcolor: alpha('#000000', 0.45),
        backdropFilter: hasVisual ? 'blur(1px)' : undefined,
      }}
    >
      <StarIcon sx={{ fontSize: tierValue({ xs: 10, sm: 12 }, tier), color: '#FFD700' }} />
      <Typography
        sx={{
          fontSize: tierValue({ xs: 9, sm: 10.5 }, tier),
          fontWeight: 700,
          lineHeight: 1,
          color: appColors.textPrimary,
        }}
      >
        {formatCompact(points)}
      </Typography>
    </Box>
  );
}
