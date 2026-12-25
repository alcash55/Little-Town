import type { ReactElement } from 'react';
import { Alert, Button } from '@mui/material';

export interface RosterErrorAlertProps {
  message: string;
  loading: boolean;
  onRetry: () => Promise<unknown>;
}

/** A failed roster load, with a button that runs it again. */
export function RosterErrorAlert({
  message,
  loading,
  onRetry,
}: RosterErrorAlertProps): ReactElement {
  return (
    <Alert
      severity="error"
      action={
        <Button color="inherit" size="small" disabled={loading} onClick={() => void onRetry()}>
          Retry
        </Button>
      }
    >
      {message}
    </Alert>
  );
}
