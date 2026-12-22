import { Alert } from '@mui/material';

interface PageAlertsProps {
  maxWidth: number | string;
  showExistingWarning: boolean;
  warningMessage?: string;
  successMessage?: string;
  submitted: boolean;
  error?: string | null;
}

export function PageAlerts({
  maxWidth,
  showExistingWarning,
  warningMessage,
  successMessage,
  submitted,
  error,
}: PageAlertsProps): React.JSX.Element {
  const sx = { width: '100%', maxWidth };
  return (
    <>
      {showExistingWarning && (
        <Alert severity="warning" variant="outlined" sx={sx}>
          {warningMessage ?? 'Existing data was found. Submitting will overwrite it.'}
        </Alert>
      )}
      {submitted && successMessage && (
        <Alert severity="success" sx={sx}>
          {successMessage}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={sx}>
          {error}
        </Alert>
      )}
    </>
  );
}
