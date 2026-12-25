import type { ReactElement } from 'react';
import { Alert } from '@mui/material';

interface QueueAlertsProps {
  teamsBoardError: string | null;
  dismissTeamsBoardError: () => void;
  reviewConflict: string | null;
  dismissReviewConflict: () => void;
}

/** Dismissible, non-fatal notices shown above the pending grid. */
export function QueueAlerts({
  teamsBoardError,
  dismissTeamsBoardError,
  reviewConflict,
  dismissReviewConflict,
}: QueueAlertsProps): ReactElement {
  return (
    <>
      {teamsBoardError && (
        <Alert severity="warning" sx={{ width: '100%' }} onClose={dismissTeamsBoardError}>
          {teamsBoardError}
        </Alert>
      )}
      {reviewConflict && (
        <Alert severity="info" sx={{ width: '100%' }} onClose={dismissReviewConflict}>
          {reviewConflict}
        </Alert>
      )}
    </>
  );
}
