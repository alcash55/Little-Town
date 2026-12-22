import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutlined';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlined';
import BlockIcon from '@mui/icons-material/Block';
import { appColors } from '../../../layout/Theme';
import { SOFT_PASS_AFTER_FAILURES } from '../useRsnConfirmation';
import type { RsnConfirmation } from '../useRsnConfirmation';

interface RsnStatusMessageProps {
  rsn: RsnConfirmation;
}

function RsnDownMessage({ rsn }: RsnStatusMessageProps): React.JSX.Element {
  const { selected, failures, retry, softPass } = rsn;
  return (
    <Stack spacing={1}>
      <Alert severity="warning">
        Couldn't reach the RSN tracking service to confirm "{selected}"
        {failures > 1 ? ` (attempt ${failures})` : ''}.
      </Alert>
      <Stack direction="row" spacing={1}>
        <Button size="small" onClick={retry} sx={{ color: appColors.accent }}>
          Retry
        </Button>
        {failures >= SOFT_PASS_AFTER_FAILURES && (
          <Button size="small" onClick={softPass} sx={{ color: appColors.accent }}>
            Continue without verifying
          </Button>
        )}
      </Stack>
    </Stack>
  );
}

function RsnStatusBody({ rsn }: RsnStatusMessageProps): React.JSX.Element | null {
  const { selected, status } = rsn;
  switch (status) {
    case 'valid':
      return (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'success.main' }}>
          <CheckCircleOutlineIcon fontSize="small" />
          <Typography variant="caption">
            Your RuneScape name is connected to your account.
          </Typography>
        </Stack>
      );
    case 'invalid':
      return (
        <Alert severity="error" icon={<ErrorOutlineIcon fontSize="small" />}>
          "{selected}" wasn't found on the OSRS hiscores. Check the spelling and try again.
        </Alert>
      );
    case 'taken':
      return (
        <Alert severity="error" icon={<BlockIcon fontSize="small" />}>
          "{selected}" is already claimed by a different account. If that's you under another login,
          ask a clan admin for help.
        </Alert>
      );
    case 'down':
      return <RsnDownMessage rsn={rsn} />;
    case 'soft-passed':
      return (
        <Alert severity="info">
          Continuing without verification. The tracking service kept failing, not your name. You can
          always sort out a mismatch later via Team Drafter.
        </Alert>
      );
    default:
      return null;
  }
}

/** Live region announcing the outcome of the latest "Find and connect" attempt. */
export function RsnStatusMessage({ rsn }: RsnStatusMessageProps): React.JSX.Element {
  return (
    <Box sx={{ mt: 1.5, textAlign: 'left' }} role="status" aria-live="polite">
      <RsnStatusBody rsn={rsn} />
    </Box>
  );
}
