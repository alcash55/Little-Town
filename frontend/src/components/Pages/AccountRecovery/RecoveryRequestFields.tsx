import { TextField, Typography } from '@mui/material';

interface RecoveryRequestFieldsProps {
  email: string;
  disabled: boolean;
  /** Id of the visible error message, or null. A request failure is not an email error, so the field is described but not marked invalid. */
  errorId: string | null;
  onEmailChange: (value: string) => void;
}

export function RecoveryRequestFields({
  email,
  disabled,
  errorId,
  onEmailChange,
}: RecoveryRequestFieldsProps): React.JSX.Element {
  return (
    <>
      <Typography>
        Enter your account email. If your account has no email, contact a clan admin for a
        single-use recovery link.
      </Typography>
      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => onEmailChange(event.target.value)}
        disabled={disabled}
        slotProps={{ htmlInput: { 'aria-describedby': errorId ?? undefined } }}
      />
    </>
  );
}
