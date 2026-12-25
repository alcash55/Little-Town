import type { ReactElement } from 'react';
import { TextField } from '@mui/material';
import { isWholeNumber, type NumberInput } from './boardTiles';

interface Props {
  id: string;
  label: string;
  /** The smallest number the field accepts. */
  min: number;
  value: NumberInput;
  onChange: (value: NumberInput) => void;
}

/** Number('') is 0, so a cleared field has to be kept apart from a typed 0. */
const parseNumber = (text: string): NumberInput => (text.trim() === '' ? null : Number(text));

export function TileNumberField({ id, label, min, value, onChange }: Props): ReactElement {
  // Undefined means nobody has typed yet, which is too early for an error.
  const invalid = value !== undefined && !isWholeNumber(value, min);
  return (
    <TextField
      id={id}
      label={label}
      type="number"
      fullWidth
      required
      value={value ?? ''}
      onChange={(e) => onChange(parseNumber(e.target.value))}
      error={invalid}
      helperText={invalid ? `Enter a whole number of ${min} or more.` : undefined}
      slotProps={{ htmlInput: { min, step: 1 } }}
      // error.light: the default red is under 4.5:1 on the edit dialog.
      sx={{
        '& .MuiFormHelperText-root.Mui-error, & .MuiInputLabel-root.Mui-error': {
          color: 'error.light',
        },
      }}
    />
  );
}
