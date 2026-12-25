import type { ReactElement } from 'react';
import { Alert, Button, CircularProgress } from '@mui/material';
import PageLayout from '../../../../layout/PageLayout/PageLayout';
import { appColors } from '../../../../layout/Theme';
import { AllCaughtUp } from './AllCaughtUp';
import { AttributionSection } from './AttributionSection';
import { PendingGrid } from './PendingGrid';
import { PendingToolbar } from './PendingToolbar';
import { QueueAlerts } from './QueueAlerts';
import { ScreenshotNotices } from './ScreenshotNotices';
import { useScreenshotSubmission } from './useScreenshotSubmission';

const TITLE = 'Screenshot Submissions';

function ScreenshotSubmission(): ReactElement {
  const state = useScreenshotSubmission();
  const { loading, permissionDenied, error, refresh } = state;

  if (loading) {
    return (
      <PageLayout title={TITLE} align="center">
        <CircularProgress sx={{ color: appColors.accent }} />
      </PageLayout>
    );
  }

  if (permissionDenied) {
    return <PageLayout title={TITLE} align="center" permissionDenied />;
  }

  if (error) {
    return (
      <PageLayout title={TITLE} align="center">
        <Alert severity="error" sx={{ width: '100%', maxWidth: 500 }}>
          {error}
        </Alert>
        <Button
          variant="outlined"
          onClick={() => void refresh()}
          sx={{ color: appColors.accent, borderColor: appColors.accent }}
        >
          Retry
        </Button>
      </PageLayout>
    );
  }

  return (
    <PageLayout title={TITLE} maxWidth="full">
      <ScreenshotNotices bingo={state.bingo} />
      <PendingToolbar
        pendingCount={state.pending.length}
        refreshing={state.refreshing}
        onRefresh={() => void refresh()}
      />
      <QueueAlerts
        teamsBoardError={state.teamsBoardError}
        dismissTeamsBoardError={state.dismissTeamsBoardError}
        reviewConflict={state.reviewConflict}
        dismissReviewConflict={state.dismissReviewConflict}
      />
      {state.pending.length === 0 ? <AllCaughtUp /> : <PendingGrid state={state} />}
      <AttributionSection state={state} />
    </PageLayout>
  );
}

export default ScreenshotSubmission;
