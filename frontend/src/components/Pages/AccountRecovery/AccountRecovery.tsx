import { Alert, Button, CircularProgress, Stack } from '@mui/material';
import { Link } from 'react-router-dom';
import PageLayout from '../../../layout/PageLayout/PageLayout';
import { RecoveryForm } from './RecoveryForm';
import { RecoveryNotice } from './RecoveryNotice';
import { useAccountRecovery } from './useAccountRecovery';

export function AccountRecovery(): React.JSX.Element {
  const { state, error, busy, form, submit, requestNewLink } = useAccountRecovery();
  const showForm = state === 'request' || state === 'ready';
  return (
    <PageLayout title="Recover your account" maxWidth={480} contentSx={{ alignItems: 'stretch' }}>
      <Stack spacing={3}>
        {error && <Alert severity="error">{error}</Alert>}
        {state === 'checking' && !error && <CircularProgress aria-label="Checking recovery link" />}
        <RecoveryNotice state={state} onRequestNewLink={requestNewLink} />
        {showForm && (
          <RecoveryForm isReset={state === 'ready'} busy={busy} form={form} onSubmit={submit} />
        )}
        <Button component={Link} to="/">
          Back to home
        </Button>
      </Stack>
    </PageLayout>
  );
}

export default AccountRecovery;
