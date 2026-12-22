import type { FormEvent } from 'react';
import { Button, Stack } from '@mui/material';
import { RecoveryRequestFields } from './RecoveryRequestFields';
import { RecoveryResetFields } from './RecoveryResetFields';
import type { RecoveryForm as RecoveryFormModel } from './useRecoveryForm';

interface RecoveryFormProps {
  isReset: boolean;
  busy: boolean;
  form: RecoveryFormModel;
  onSubmit: (event: FormEvent) => Promise<void>;
}

function submitLabel(isReset: boolean, busy: boolean): string {
  if (busy) return 'Please wait...';
  return isReset ? 'Set new password' : 'Send recovery link';
}

export function RecoveryForm({
  isReset,
  busy,
  form,
  onSubmit,
}: RecoveryFormProps): React.JSX.Element {
  return (
    <Stack component="form" spacing={2} onSubmit={onSubmit}>
      {isReset ? (
        <RecoveryResetFields form={form} disabled={busy} />
      ) : (
        <RecoveryRequestFields email={form.email} disabled={busy} onEmailChange={form.setEmail} />
      )}
      <Button type="submit" variant="contained" disabled={busy}>
        {submitLabel(isReset, busy)}
      </Button>
    </Stack>
  );
}
