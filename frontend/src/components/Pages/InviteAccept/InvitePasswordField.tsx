import { useState } from 'react';
import { IconButton, InputAdornment, TextField } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import { describedBy } from '../../../utils/formA11y';
import {
  PASSWORD_MIN_LENGTH,
  PASSWORD_TOO_LONG,
  passwordTooLong,
} from '../../../utils/passwordPolicy';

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
  const tooLong = passwordTooLong(value);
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
      helperText={tooLong ? PASSWORD_TOO_LONG : `At least ${PASSWORD_MIN_LENGTH} characters`}
      error={errorId !== null || tooLong}
      slotProps={{
        htmlInput: {
          minLength: PASSWORD_MIN_LENGTH,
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
