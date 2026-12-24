import { useState } from 'react';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { describedBy } from '../../../utils/formA11y';

interface InvitePasswordFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Id of the error message that rejects the password, or null when it is not rejected. */
  errorId: string | null;
}

export function InvitePasswordField({
  value,
  onChange,
  errorId,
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
      error={errorId !== null}
      slotProps={{
        htmlInput: {
          minLength: 8,
          'aria-describedby': describedBy('invite-password-helper-text', errorId),
        },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                type="button"
                aria-label={show ? 'Hide password' : 'Show password'}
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
