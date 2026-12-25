import { Button, CircularProgress, Stack } from '@mui/material';
import { Link } from 'react-router-dom';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { RecoveryErrorAlert } from './RecoveryErrorAlert';
import { RecoveryForm } from './RecoveryForm';
import { RecoveryNotice } from './RecoveryNotice';
import { useAccountRecovery } from './useAccountRecovery';
import { RECOVERY_ERROR_ID } from './recoveryTypes';
import { useRecoveryFocus } from './useRecoveryFocus';

export function AccountRecovery(): React.JSX.Element {
  const { state, error, invalidField, busy, form, submit, requestNewLink, recheckLink } =
    useAccountRecovery();
  const showForm = state === 'request' || state === 'ready';
  const { outcomeRef, formRef, focusFormNext } = useRecoveryFocus(state, showForm);
  const showOutcome = !showForm && state !== 'checking';
  const checkFailed = state === 'checking' && Boolean(error);
  // Rechecking removes the button that holds focus, so ask for the form first.
  const recheckAndFocus = (): void => {
    focusFormNext();
    recheckLink();
  };

  return (
    <PageLayout title="Recover your account" maxWidth={480} contentSx={{ alignItems: 'stretch' }}>
      <Stack spacing={3}>
        <RecoveryErrorAlert error={error} />
        {state === 'checking' && !error && <CircularProgress aria-label="Checking recovery link" />}
        {checkFailed && <Button onClick={recheckAndFocus}>Check link again</Button>}
        {showOutcome && (
          <Stack spacing={3} ref={outcomeRef} tabIndex={-1}>
            <RecoveryNotice
              state={state}
              onRequestNewLink={() => {
                focusFormNext();
                requestNewLink();
              }}
            />
          </Stack>
        )}
        {showForm && (
          <div ref={formRef}>
            <RecoveryForm
              isReset={state === 'ready'}
              busy={busy}
              form={form}
              errorId={error ? RECOVERY_ERROR_ID : null}
              invalidField={invalidField}
              onSubmit={submit}
            />
          </div>
        )}
        <Button component={Link} to="/">
          Back to home
        </Button>
      </Stack>
    </PageLayout>
  );
}

export default AccountRecovery;
