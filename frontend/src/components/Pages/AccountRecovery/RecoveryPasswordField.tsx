import { IconButton, InputAdornment, TextField } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';

interface RecoveryPasswordFieldProps {
  id: string;
  /** Id of the error message that rejects this field, or null when it is not rejected. */
  errorId: string | null;
  label: string;
  value: string;
  visible: boolean;
  disabled: boolean;
  showLabel: string;
  hideLabel: string;
  onChange: (value: string) => void;
  onToggle: () => void;
}

export function RecoveryPasswordField(props: RecoveryPasswordFieldProps): React.JSX.Element {
  const { id, errorId, label, value, visible, disabled, showLabel, hideLabel, onChange, onToggle } = props;
  return (
    <TextField
      id={id}
      error={errorId !== null}
      label={label}
      type={visible ? 'text' : 'password'}
      autoComplete="new-password"
      required
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      slotProps={{
        htmlInput: { 'aria-describedby': errorId ?? undefined },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                type="button"
                aria-label={visible ? hideLabel : showLabel}
                onClick={onToggle}
                onMouseDown={(event) => event.preventDefault()}
                disabled={disabled}
                edge="end"
              >
                {visible ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
