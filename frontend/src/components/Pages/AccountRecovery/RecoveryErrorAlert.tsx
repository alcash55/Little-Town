import { Alert } from '@mui/material';
import { RECOVERY_ERROR_ID } from './recoveryTypes';

export function RecoveryErrorAlert({ error }: { error: string }): React.JSX.Element | null {
  if (!error) return null;
  return (
    <Alert id={RECOVERY_ERROR_ID} severity="error">
      {error}
    </Alert>
  );
}
