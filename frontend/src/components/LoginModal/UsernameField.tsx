import { TextField } from '@mui/material';
import { loginFieldSx, loginLabelSx } from './loginFieldStyles';

interface UsernameFieldProps {
  /** Id of the error message that describes this field, or null when there is none. */
  errorId: string | null;
  invalid: boolean;
  value: string;
  onChange: (value: string) => void;
}

export function UsernameField({
  value,
  onChange,
  errorId,
  invalid,
}: UsernameFieldProps): React.JSX.Element {
  return (
    <TextField
      label="Username"
      variant="outlined"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      fullWidth
      size="small"
      autoFocus
      autoComplete="username"
      error={invalid}
      sx={loginFieldSx}
      slotProps={{
        htmlInput: { 'aria-describedby': errorId ?? undefined },
        inputLabel: { sx: loginLabelSx },
      }}
    />
  );
}
