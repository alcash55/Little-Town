import { Typography } from '@mui/material';
import { RecoveryPasswordField } from './RecoveryPasswordField';
import type { RecoveryForm } from './useRecoveryForm';

interface RecoveryResetFieldsProps {
  form: RecoveryForm;
  disabled: boolean;
}

export function RecoveryResetFields({
  form,
  disabled,
}: RecoveryResetFieldsProps): React.JSX.Element {
  return (
    <>
      <Typography>
        Use at least 12 characters. Resetting your password will sign you out on your other devices.
      </Typography>
      <RecoveryPasswordField
        label="New password"
        value={form.password}
        visible={form.showPassword}
        disabled={disabled}
        showLabel="Show new password"
        hideLabel="Hide new password"
        onChange={form.setPassword}
        onToggle={form.toggleShowPassword}
      />
      <RecoveryPasswordField
        label="Confirm new password"
        value={form.confirmation}
        visible={form.showConfirmation}
        disabled={disabled}
        showLabel="Show password confirmation"
        hideLabel="Hide password confirmation"
        onChange={form.setConfirmation}
        onToggle={form.toggleShowConfirmation}
      />
    </>
  );
}
