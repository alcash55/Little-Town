import { Box, Skeleton, Stack } from '@mui/material';
import { appColors } from '../../../layout/Theme';

export function BingoSkeletonHero(): React.JSX.Element {
  return (
    <Box
      sx={{
        width: '100%',
        borderRadius: 3,
        border: `1px solid ${appColors.subtleBorder}`,
        p: { xs: 2.5, sm: 3.5 },
        boxSizing: 'border-box',
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
        }}
      >
        <Stack spacing={1}>
          <Skeleton
            variant="text"
            width={220}
            height={44}
            sx={{ bgcolor: appColors.subtleBorder }}
          />
          <Skeleton
            variant="rounded"
            width={140}
            height={28}
            sx={{ bgcolor: appColors.subtleBorder, borderRadius: 4 }}
          />
        </Stack>
        <Skeleton
          variant="rounded"
          width={200}
          height={36}
          sx={{ bgcolor: appColors.subtleBorder, borderRadius: 2 }}
        />
      </Stack>
    </Box>
  );
}
