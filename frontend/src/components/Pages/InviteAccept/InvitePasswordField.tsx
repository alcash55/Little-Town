import { useState } from 'react';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

interface InvitePasswordFieldProps {
  value: string;
  onChange: (value: string) => void;
}

export function InvitePasswordField({
  value,
  onChange,
}: InvitePasswordFieldProps): React.JSX.Element {
  const [show, setShow] = useState(false);
  return (
    <TextField
      id="invite-password"
      label="Password"
      variant="outlined"
      type={show ? 'text' : 'password'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      fullWidth
      required
      autoComplete="new-password"
      helperText="At least 8 characters"
      slotProps={{
        htmlInput: { minLength: 8 },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                type="button"
                aria-label={show ? 'Hide password' : 'Show password'}
                aria-pressed={show}
                onClick={() => setShow((v) => !v)}
                onMouseDown={(event) => event.preventDefault()}
                edge="end"
                size="small"
              >
                {show ? (
                  <VisibilityOffIcon fontSize="small" />
                ) : (
                  <VisibilityIcon fontSize="small" />
                )}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
