import { TextField, Typography } from '@mui/material';

interface RecoveryRequestFieldsProps {
  email: string;
  disabled: boolean;
  onEmailChange: (value: string) => void;
}

export function RecoveryRequestFields({
  email,
  disabled,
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
      />
    </>
  );
}
