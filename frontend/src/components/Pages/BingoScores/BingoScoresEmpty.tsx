import { Box, Typography } from '@mui/material';
import ShowChartIcon from '@mui/icons-material/ShowChart';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { appColors } from '../../../layout/Theme';

export function BingoScoresEmpty(): React.JSX.Element {
  return (
    <PageLayout title="Total Team XP" align="center">
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: 1.5,
          py: 4,
        }}
      >
        <ShowChartIcon sx={{ fontSize: 48, color: appColors.mutedText }} />
        <Typography variant="h6">No team XP history yet</Typography>
        <Typography
          variant="body2"
          sx={{ color: appColors.textSecondary, textAlign: 'left', maxWidth: 420 }}
        >
          Once the bingo is active and player snapshots start rolling in, each team's total XP
          gained will show up here.
        </Typography>
      </Box>
    </PageLayout>
  );
}
