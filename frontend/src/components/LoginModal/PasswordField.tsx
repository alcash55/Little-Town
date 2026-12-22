import { useState } from 'react';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { loginFieldSx, loginLabelSx } from './loginFieldStyles';

interface PasswordFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function PasswordField({ value, onChange }: PasswordFieldProps): React.JSX.Element {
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
      sx={loginFieldSx}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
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
