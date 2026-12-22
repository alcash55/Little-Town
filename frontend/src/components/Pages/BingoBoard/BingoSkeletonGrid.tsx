import { Box, Skeleton } from '@mui/material';
import { appColors } from '../../../layout/Theme';

// A 5x5 board is the largest real board size (see BingoDetails' size picker),
// so this shape is a representative stand-in while the real tile count is
// still unknown.
const SKELETON_COLUMNS = 5;
const SKELETON_TILES = 25;

export function BingoSkeletonGrid(): React.JSX.Element {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: `repeat(${SKELETON_COLUMNS}, 1fr)`,
        gap: { xs: 1, sm: 1.5 },
        width: '100%',
      }}
    >
      {Array.from({ length: SKELETON_TILES }).map((_, i) => (
        // Skeleton sizes itself from its own default height rather than the
        // grid cell, so `aspectRatio` on the Skeleton itself is ignored —
        // give it a square wrapper and have it fill that instead.
        <Box key={i} sx={{ aspectRatio: '1', width: '100%' }}>
          <Skeleton
            variant="rounded"
            width="100%"
            height="100%"
            sx={{ borderRadius: 2, bgcolor: appColors.subtleBorder }}
          />
        </Box>
      ))}
    </Box>
  );
}
