import { Typography } from '@mui/material';
import { PASSWORD_MIN_LENGTH } from '../../../utils/passwordPolicy';
import { RecoveryPasswordField } from './RecoveryPasswordField';
import { RECOVERY_FIELD_IDS, type InvalidField } from './recoveryTypes';
import type { RecoveryForm } from './useRecoveryForm';

interface RecoveryResetFieldsProps {
  form: RecoveryForm;
  disabled: boolean;
  errorId: string | null;
  invalidField: InvalidField | null;
}

export function RecoveryResetFields({
  form,
  disabled,
  errorId,
  invalidField,
}: RecoveryResetFieldsProps): React.JSX.Element {
  return (
    <>
      <Typography>
        Use at least {PASSWORD_MIN_LENGTH} characters. Resetting your password will sign you out on your other devices.
      </Typography>
      <RecoveryPasswordField
        id={RECOVERY_FIELD_IDS.password}
        errorId={invalidField === 'password' ? errorId : null}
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
        id={RECOVERY_FIELD_IDS.confirmation}
        errorId={invalidField === 'confirmation' ? errorId : null}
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
