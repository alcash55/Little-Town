import { TextField } from '@mui/material';
import { loginFieldSx, loginLabelSx } from './loginFieldStyles';

interface UsernameFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function UsernameField({ value, onChange }: UsernameFieldProps): React.JSX.Element {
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
      sx={loginFieldSx}
      slotProps={{ inputLabel: { sx: loginLabelSx } }}
    />
  );
}
