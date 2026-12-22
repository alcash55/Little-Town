import { Alert, Button } from '@mui/material';
import type { RecoveryState } from './recoveryTypes';

interface RecoveryNoticeProps {
  state: RecoveryState;
  onRequestNewLink: () => void;
}

const LINK_PROBLEMS: Partial<Record<RecoveryState, string>> = {
  expired: 'This recovery link has expired.',
  used: 'This recovery link has already been used.',
  invalid: 'This recovery link is invalid or has been replaced.',
};

/** The outcome message for states that show no form. */
export function RecoveryNotice({
  state,
  onRequestNewLink,
}: RecoveryNoticeProps): React.JSX.Element | null {
  const linkProblem = LINK_PROBLEMS[state];
  if (linkProblem) {
    return (
      <>
        <Alert severity="warning">
          {linkProblem} Request a new link, or contact a clan admin if your account has no email.
        </Alert>
        <Button onClick={onRequestNewLink}>Request a new link</Button>
      </>
    );
  }
  if (state === 'confirmation') {
    return (
      <Alert severity="info">
        If an account matches that email, a recovery link will be sent. Check your inbox and spam
        folder. Links expire after one hour. If you have no email on your account, contact a clan
        admin.
      </Alert>
    );
  }
  if (state === 'complete') {
    return (
      <Alert severity="success">
        Your password has changed. All previous sessions have ended. Log in with your new password.
      </Alert>
    );
  }
  return null;
}
