import { Stack } from '@mui/material';
import { BingoSkeletonGrid } from './BingoSkeletonGrid';
import { BingoSkeletonHero } from './BingoSkeletonHero';

/**
 * Loading state for the board page. A skeleton grid (rather than a bare
 * spinner) previews the real layout, hero header plus square tile grid, so
 * the page doesn't visually "jump" once data arrives.
 */
export function BingoBoardSkeleton(): React.JSX.Element {
  return (
    <Stack spacing={2} sx={{ width: '100%', alignItems: 'center' }}>
      <BingoSkeletonHero />
      <BingoSkeletonGrid />
    </Stack>
  );
}
