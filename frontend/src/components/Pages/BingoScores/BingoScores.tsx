import { useMemo } from 'react';
import { Alert, Button, CircularProgress, Typography } from '@mui/material';
import { useBingoScores } from './useBingoScores';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { appColors } from '../../../layout/Theme';
import { buildScoresChart, rankTeams } from './buildScoresChart';
import { BingoScoresEmpty } from './BingoScoresEmpty';
import { TeamXpChart } from './TeamXpChart';
import { TeamXpStandings } from './TeamXpStandings';

const BingoScores = (): React.JSX.Element => {
  const { teams, loading, error, refetch } = useBingoScores();
  const chart = useMemo(() => buildScoresChart(teams), [teams]);
  const hasHistory =
    chart.dates.length > 0 && chart.series.some((s) => s.data.some((v) => v !== null));

  if (loading) {
    return (
      <PageLayout title="Total Team XP" align="center">
        <CircularProgress sx={{ color: appColors.accent }} />
      </PageLayout>
    );
  }

  if (error) {
    return (
      <PageLayout title="Total Team XP" align="center">
        <Alert severity="error" sx={{ width: '100%', maxWidth: 500 }}>
          {error}
        </Alert>
        <Button variant="outlined" onClick={() => void refetch()} sx={{ mt: 2 }}>
          Retry
        </Button>
      </PageLayout>
    );
  }

  if (!hasHistory) return <BingoScoresEmpty />;

  return (
    <PageLayout title="Total Team XP" maxWidth="full">
      <Typography color="text.secondary">
        Team experience gained during this competition. Drop points and XP are tracked separately.
      </Typography>
      <TeamXpStandings ranking={rankTeams(teams)} />
      <TeamXpChart {...chart} />
    </PageLayout>
  );
};

export default BingoScores;
