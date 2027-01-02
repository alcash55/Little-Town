import { useState } from 'react';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { loginFieldSx, loginLabelSx } from './loginFieldStyles';

interface PasswordFieldProps {
  /** Id of the error message that describes this field, or null when there is none. */
  errorId: string | null;
  invalid: boolean;
  value: string;
  onChange: (value: string) => void;
}

export function PasswordField({
  value,
  onChange,
  errorId,
  invalid,
}: PasswordFieldProps): React.JSX.Element {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <TextField
      label="Password"
      variant="outlined"
      type={showPassword ? 'text' : 'password'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      fullWidth
      size="small"
      autoComplete="current-password"
      error={invalid}
      sx={loginFieldSx}
      slotProps={{
        htmlInput: { 'aria-describedby': errorId ?? undefined },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((v) => !v)}
                onMouseDown={(event) => event.preventDefault()}
                edge="end"
                size="small"
                sx={{ color: 'rgba(255,255,255,0.5)', '&:hover': { color: 'white' } }}
              >
                {showPassword ? (
                  <VisibilityOffIcon fontSize="small" />
                ) : (
                  <VisibilityIcon fontSize="small" />
                )}
              </IconButton>
            </InputAdornment>
          ),
        },
        inputLabel: { sx: loginLabelSx },
      }}
    />
  );
}
