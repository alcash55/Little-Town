import { Alert } from '@mui/material';
import type { ReactElement } from 'react';
import type { FinalRefresh } from '../BingoDetails/bingoDetailsApi';

/** Tells admins whether an ended bingo's scores can still change. */
export function FinalScoresAlert({ refresh }: { refresh: FinalRefresh }): ReactElement {
  if (!refresh.finished) {
    return (
      <Alert severity="info" sx={{ width: '100%' }}>
        Scores are refreshing one last time and may still change. Accounts that fail to load are
        tried again for up to an hour.
      </Alert>
    );
  }
  if (refresh.missing.length > 0) {
    return (
      <Alert severity="warning" sx={{ width: '100%' }}>
        Scores are final. These accounts kept their last saved score because the hiscores did not
        load in time: {refresh.missing.join(', ')}.
      </Alert>
    );
  }
  return (
    <Alert severity="success" sx={{ width: '100%' }}>
      Scores are final.
    </Alert>
  );
}
