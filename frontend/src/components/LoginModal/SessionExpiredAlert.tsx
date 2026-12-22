import { Alert } from '@mui/material';

export function SessionExpiredAlert(): React.JSX.Element {
  return (
    <Alert
      severity="warning"
      variant="outlined"
      sx={{
        color: 'warning.light',
        borderColor: 'warning.light',
        '& .MuiAlert-icon': { color: 'warning.light' },
      }}
    >
      Your session has expired. Please log in again.
    </Alert>
  );
}
