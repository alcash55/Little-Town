import { Alert, CircularProgress, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import PageLayout from '../../../../layout/PageLayout/PageLayout';
import { appColors } from '../../../../layout/Theme';
import { ActiveOverview } from './ActiveOverview';
import { PlannedOverview } from './PlannedOverview';
import { useBingoOverview } from './useBingoOverview';

function BingoOverview(): ReactElement {
  const state = useBingoOverview();
  const { bingo, loading, permissionDenied, error, isPlanned } = state;

  if (loading) {
    return (
      <PageLayout title="Bingo Overview" align="center">
        <CircularProgress sx={{ color: appColors.accent }} />
      </PageLayout>
    );
  }

  // Permission-denied takes precedence over the error and empty states: the
  // caller cannot see the answer either way, so the page must not render as
  // if there is definitely no bingo.
  if (permissionDenied) {
    return <PageLayout title="Bingo Overview" align="center" permissionDenied />;
  }

  if (error) {
    return (
      <PageLayout title="Bingo Overview">
        <Alert severity="error">{error}</Alert>
      </PageLayout>
    );
  }

  if (!bingo) {
    return (
      <PageLayout title="Bingo Overview" align="center">
        <Typography>No bingo has been set up yet. Head to Bingo Details to get started.</Typography>
      </PageLayout>
    );
  }

  if (isPlanned) return <PlannedOverview bingo={bingo} state={state} />;
  return <ActiveOverview bingo={bingo} state={state} />;
}

export default BingoOverview;
