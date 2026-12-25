import { Alert, Typography } from '@mui/material';
import type { ReactElement } from 'react';
import type { StartWait } from '../BingoDetails/bingoDetailsApi';

function namesOf(wait: StartWait, found: boolean): string {
  return wait.accounts
    .filter((account) => account.found === found)
    .map((account) => account.rsn)
    .join(', ');
}

/** Tells admins why a planned bingo is past its start date but has not started. */
export function StartWaitAlert({ wait }: { wait: StartWait }): ReactElement {
  if (wait.ended) {
    return (
      <Alert severity="error" sx={{ width: '100%' }}>
        This bingo never started and its end date has passed. Set new dates in Bingo Details.
      </Alert>
    );
  }
  const notFound = namesOf(wait, false);
  const notLoaded = namesOf(wait, true);
  return (
    <Alert severity="warning" sx={{ width: '100%' }}>
      <Typography variant="body2" sx={{ fontWeight: 600 }}>
        The bingo is waiting to start until every account has a starting score.
      </Typography>
      {notFound && (
        <Typography variant="body2">
          Not on the hiscores: {notFound}. Correct the name or remove the account.
        </Typography>
      )}
      {notLoaded && (
        <Typography variant="body2">The hiscores did not load for: {notLoaded}.</Typography>
      )}
      <Typography variant="body2">The server tries again about every 5 minutes.</Typography>
    </Alert>
  );
}

interface MissingBaselinesAlertProps {
  names: string[];
  ended: boolean;
}

/** Names accounts whose XP and kills cannot count because no starting score was saved. */
export function MissingBaselinesAlert({ names, ended }: MissingBaselinesAlertProps): ReactElement {
  return (
    <Alert severity="warning" sx={{ width: '100%' }}>
      No starting score for: {names.join(', ')}.{' '}
      {ended
        ? 'Their XP and kills did not count in this bingo.'
        : 'Their XP and kills count only from when it loads. The server tries again about every 20 minutes.'}
    </Alert>
  );
}
