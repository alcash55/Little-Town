import { Typography } from '@mui/material';
import { tierValue, type SizeTier } from './tileSizeTier';

interface BingoTileLabelProps {
  task: string;
  completed: boolean;
  hasVisual: boolean;
  tier: SizeTier | null;
}

export function BingoTileLabel({
  task,
  completed,
  hasVisual,
  tier,
}: BingoTileLabelProps): React.JSX.Element {
  const padX = hasVisual ? { xs: 0.75, sm: 1.25 } : { xs: 0.75, sm: 1.5 };
  const padBottom = hasVisual ? { xs: 0.6, sm: 1 } : { xs: 0.75, sm: 1.5 };
  return (
    <Typography
      variant="body2"
      sx={{
        position: hasVisual ? 'absolute' : 'static',
        left: hasVisual ? 0 : undefined,
        right: hasVisual ? 0 : undefined,
        bottom: hasVisual ? 0 : undefined,
        px: tierValue(padX, tier),
        pb: tierValue(padBottom, tier),
        pt: hasVisual ? 0 : tierValue({ xs: 0.75, sm: 1.5 }, tier),
        fontSize: tierValue({ xs: 11, sm: 13 }, tier),
        fontWeight: completed ? 600 : 400,
        lineHeight: 1.25,
        display: '-webkit-box',
        WebkitLineClamp: tierValue(hasVisual ? { xs: 2, sm: 3 } : { xs: 3, sm: 5 }, tier),
        WebkitBoxOrient: 'vertical',
        overflow: 'hidden',
      }}
    >
      {task}
    </Typography>
  );
}
